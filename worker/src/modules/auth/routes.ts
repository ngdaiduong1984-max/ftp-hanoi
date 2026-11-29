import { audit, ipRateKey, requestMeta } from "../../lib/audit";
import type { ApiModule } from "../../lib/env";
import { ApiError, badRequest } from "../../lib/errors";
import { BCRYPT_COST, passwordProblem } from "../../lib/password";
import { hitRateLimit } from "../../lib/rateLimit";
import { createSession, requireSession } from "./session";

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
export const LOGIN_IP_LIMIT = { limit: 20, windowMinutes: 10 };
/** Giới hạn thử mật khẩu hiện tại khi đổi mật khẩu (chặn dò bằng token bị lộ). */
export const CHANGE_PASSWORD_LIMIT = { limit: 10, windowMinutes: 15 };
/** Muối bcrypt cố định cho lượt băm giả khi không có tài khoản (cân thời gian phản hồi). */
const DUMMY_SALT = "$2a$10$CwTycUXWue0Thq9StjUM0u";

const MINUTE = 60_000;
const USERNAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*\.[a-z0-9]+([.-][a-z0-9]+)*$/;

const invalidLogin = () =>
  new ApiError(
    401,
    "INVALID_LOGIN",
    "Tên đăng nhập hoặc mật khẩu không đúng. Nhập sai 5 lần liên tiếp, tài khoản sẽ tạm khoá 15 phút.",
  );

interface LoginRow {
  id: string;
  unit_id: string;
  ok: boolean;
  disabled: boolean;
  locked_until: Date | null;
  must_change_password: boolean;
  totp_enabled: boolean;
}

export const authModule: ApiModule = (app, deps) => {
  const { db, clock } = deps;

  app.post("/auth/login", async (c) => {
    const body = await c.req.json().catch(() => null);
    const username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!username || !password || username.length > 100 || password.length > 200) {
      throw badRequest("Vui lòng nhập tên đăng nhập và mật khẩu.");
    }
    const meta = requestMeta(c);
    const now = clock.now();
    await hitRateLimit(db, now, { bucket: "login_ip", key: ipRateKey(meta.ip), ...LOGIN_IP_LIMIT });

    // Khoá dòng tài khoản trong giao dịch: các lượt đoán đồng thời phải xếp hàng,
    // nên không thể thử quá MAX_FAILED_ATTEMPTS lần trước khi bị khoá.
    const user = await db.tx(async (tx) => {
      const [row] = await tx.query<LoginRow>(
        `select id, unit_id, password_hash = extensions.crypt($2, password_hash) as ok, disabled, locked_until,
                must_change_password, totp_enabled
           from users where username = $1
            for update`,
        [username, password],
      );

      if (!row) {
        await tx.query("select extensions.crypt($1, $2)", [password, DUMMY_SALT]);
        await audit(tx, meta, {
          action: "login_failed",
          targetName: USERNAME_PATTERN.test(username) ? username : "(không hợp lệ)",
          detail: { reason: "no_user" },
        });
        return null;
      }
      const actor = { userId: row.id, unitId: row.unit_id };

      if (row.locked_until && row.locked_until > now) {
        await audit(tx, meta, { action: "login_failed", ...actor, detail: { reason: "locked" } });
        return null;
      }

      if (!row.ok) {
        const lockUntil = new Date(now.getTime() + LOCK_MINUTES * MINUTE);
        const [r] = await tx.query<{ locked: boolean }>(
          `update users
              set failed_attempts = case when failed_attempts + 1 >= $2 then 0 else failed_attempts + 1 end,
                  locked_until   = case when failed_attempts + 1 >= $2 then $3 else locked_until end
            where id = $1
          returning locked_until = $3 as locked`,
          [row.id, MAX_FAILED_ATTEMPTS, lockUntil],
        );
        await audit(tx, meta, { action: "login_failed", ...actor, detail: { reason: "wrong_password" } });
        if (r?.locked) await audit(tx, meta, { action: "account_locked", ...actor, detail: { minutes: LOCK_MINUTES } });
        return null;
      }

      if (row.disabled) {
        await audit(tx, meta, { action: "login_failed", ...actor, detail: { reason: "disabled" } });
        return null;
      }

      await tx.query(
        "update users set failed_attempts = 0, locked_until = null, last_login_at = $2 where id = $1",
        [row.id, now],
      );
      return row;
    });
    // Mọi trường hợp thất bại (sai, không có tài khoản, đang khoá, bị vô hiệu) trả cùng một thông báo.
    if (!user) throw invalidLogin();

    const token = await createSession(db, now, user.id, { mfaPassed: !user.totp_enabled, ...meta });
    await audit(db, meta, { action: "login", userId: user.id, unitId: user.unit_id });
    return c.json({ token, mustChangePassword: user.must_change_password, mfaRequired: user.totp_enabled });
  });

  /** Thông tin hiển thị ở trang đăng nhập (không cần đăng nhập). */
  app.get("/public/branding", async (c) => {
    const [row] = await db.query<{ value: { orgName?: string } }>("select value from settings where key = 'branding'");
    return c.json({ orgName: typeof row?.value?.orgName === "string" ? row.value.orgName : "" });
  });

  const anyState = requireSession(deps, { allowPasswordChange: true, allowMfaPending: true });

  app.post("/auth/change-password", requireSession(deps, { allowPasswordChange: true }), async (c) => {
    const s = c.get("session");
    const body = await c.req.json().catch(() => null);
    const current = typeof body?.currentPassword === "string" ? body.currentPassword : "";
    const next = typeof body?.newPassword === "string" ? body.newPassword : "";
    const meta = requestMeta(c);
    await hitRateLimit(db, clock.now(), { bucket: "change_password", key: s.user.id, ...CHANGE_PASSWORD_LIMIT });

    const [row] = await db.query<{ ok: boolean; same: boolean }>(
      `select password_hash = extensions.crypt($2, password_hash) as ok,
              password_hash = extensions.crypt($3, password_hash) as same
         from users where id = $1`,
      [s.user.id, current.slice(0, 200), next.slice(0, 200)],
    );
    if (!row?.ok) {
      await audit(db, meta, { action: "password_change_failed", userId: s.user.id, unitId: s.user.unitId });
      throw new ApiError(400, "WRONG_CURRENT_PASSWORD", "Mật khẩu hiện tại không đúng.");
    }
    const problem = row.same ? "Mật khẩu mới phải khác mật khẩu hiện tại." : passwordProblem(next, s.user.username);
    if (problem) throw new ApiError(400, "WEAK_PASSWORD", problem);

    const now = clock.now();
    await db.tx(async (tx) => {
      await tx.query(
        `update users set password_hash = extensions.crypt($2, extensions.gen_salt('bf', $3)),
                          must_change_password = false
          where id = $1`,
        [s.user.id, next, BCRYPT_COST],
      );
      await tx.query(
        "update sessions set revoked_at = $3 where user_id = $1 and id <> $2 and revoked_at is null",
        [s.user.id, s.sessionId, now],
      );
    });
    await audit(db, meta, { action: "password_changed", userId: s.user.id, unitId: s.user.unitId });
    return c.json({ ok: true });
  });

  app.post("/auth/logout", anyState, async (c) => {
    const s = c.get("session");
    await db.query("update sessions set revoked_at = $2 where id = $1", [s.sessionId, clock.now()]);
    await audit(db, requestMeta(c), { action: "logout", userId: s.user.id, unitId: s.user.unitId });
    return c.json({ ok: true });
  });

  app.post("/auth/logout-all", anyState, async (c) => {
    const s = c.get("session");
    await db.query("update sessions set revoked_at = $2 where user_id = $1 and revoked_at is null", [
      s.user.id,
      clock.now(),
    ]);
    await audit(db, requestMeta(c), { action: "logout_all", userId: s.user.id, unitId: s.user.unitId });
    return c.json({ ok: true });
  });

  app.get("/auth/me", anyState, async (c) => {
    const s = c.get("session");
    const [unit] = await db.query<{ id: string; code: string; kind: string; name: string }>(
      "select id, code, kind, name from units where id = $1",
      [s.user.unitId],
    );
    return c.json({
      user: {
        id: s.user.id,
        username: s.user.username,
        fullName: s.user.fullName,
        role: s.user.role,
        mustChangePassword: s.user.mustChangePassword,
        unit,
      },
      mfaPassed: s.mfaPassed,
    });
  });
};
