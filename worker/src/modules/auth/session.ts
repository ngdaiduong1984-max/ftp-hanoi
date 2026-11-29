import type { MiddlewareHandler } from "hono";
import { randomToken, sha256Hex } from "../../lib/crypto";
import type { Db, Deps } from "../../lib/deps";
import type { AppEnv, Role, SessionInfo } from "../../lib/env";
import { ApiError, unauthorized } from "../../lib/errors";

export const SESSION_ABSOLUTE_HOURS = 12;
export const SESSION_IDLE_MINUTES = 60;

export async function createSession(
  db: Db,
  now: Date,
  userId: string,
  opts: { mfaPassed: boolean; ip: string | null; userAgent: string | null },
): Promise<string> {
  const token = randomToken();
  const expires = new Date(now.getTime() + SESSION_ABSOLUTE_HOURS * 3_600_000);
  await db.query(
    `insert into sessions (user_id, token_hash, created_at, last_seen_at, expires_at, mfa_passed, ip, user_agent)
     values ($1, $2, $3, $3, $4, $5, $6, $7)`,
    [userId, await sha256Hex(token), now, expires, opts.mfaPassed, opts.ip, opts.userAgent],
  );
  return token;
}

interface SessionRow {
  session_id: string;
  mfa_passed: boolean;
  user_id: string;
  username: string;
  full_name: string;
  role: Role;
  unit_id: string;
  must_change_password: boolean;
  totp_enabled: boolean;
}

export interface SessionGateOptions {
  /** Cho phép khi tài khoản còn phải đổi mật khẩu tạm. */
  allowPasswordChange?: boolean;
  /** Cho phép khi phiên chưa qua bước OTP. */
  allowMfaPending?: boolean;
}

/**
 * Kiểm token Bearer, gắn phiên vào context. Mặc định chặn phiên chưa đổi mật khẩu tạm
 * và phiên chưa qua OTP; route nào cần mở cho các trạng thái đó phải khai báo rõ.
 */
export function requireSession(deps: Deps, gate: SessionGateOptions = {}): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const header = c.req.header("Authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token || token.length > 100) throw unauthorized();
    const now = deps.clock.now();
    const [row] = await deps.db.query<SessionRow>(
      `select s.id as session_id, s.mfa_passed, u.id as user_id, u.username, u.full_name, u.role, u.unit_id,
              u.must_change_password, u.totp_enabled
         from sessions s join users u on u.id = s.user_id
        where s.token_hash = $1
          and s.revoked_at is null
          and s.expires_at > $2
          and s.last_seen_at > $2::timestamptz - make_interval(mins => $3)
          and not u.disabled`,
      [await sha256Hex(token), now, SESSION_IDLE_MINUTES],
    );
    if (!row) throw unauthorized();
    // Gia hạn thời gian không hoạt động (ghi tối đa mỗi phút một lần).
    await deps.db.query(
      "update sessions set last_seen_at = $2 where id = $1 and last_seen_at < $2::timestamptz - interval '1 minute'",
      [row.session_id, now],
    );
    const info: SessionInfo = {
      sessionId: row.session_id,
      mfaPassed: row.mfa_passed,
      user: {
        id: row.user_id,
        username: row.username,
        fullName: row.full_name,
        role: row.role,
        unitId: row.unit_id,
        mustChangePassword: row.must_change_password,
        totpEnabled: row.totp_enabled,
      },
    };
    if (!info.mfaPassed && !gate.allowMfaPending) {
      throw new ApiError(403, "MFA_REQUIRED", "Vui lòng nhập mã xác thực OTP để tiếp tục.");
    }
    if (info.user.mustChangePassword && !gate.allowPasswordChange) {
      throw new ApiError(403, "PASSWORD_CHANGE_REQUIRED", "Vui lòng đổi mật khẩu tạm trước khi tiếp tục.");
    }
    c.set("session", info);
    await next();
  };
}
