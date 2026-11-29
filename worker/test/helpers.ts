import { createApp } from "../src/app";
import { createPgliteDb } from "../src/db/pglite";
import type { Clock, Deps } from "../src/lib/deps";

/** Đồng hồ điều khiển được để kiểm hết hạn phiên, khoá tài khoản. */
export class FakeClock implements Clock {
  constructor(private t = new Date("2026-12-01T08:00:00+07:00")) {}
  now() {
    return new Date(this.t);
  }
  advanceMinutes(m: number) {
    this.t = new Date(this.t.getTime() + m * 60_000);
  }
}

export const WEB_ORIGIN = "https://kho-thu-nghiem.example";

export async function setup() {
  const { db, pg } = await createPgliteDb();
  const clock = new FakeClock();
  const deps: Deps = {
    db,
    clock,
    drive: { ping: async () => ({ ok: true }) },
    config: { allowedOrigins: [WEB_ORIGIN], allowLocalhost: false },
  };
  const app = createApp(deps);

  // Dữ liệu giả có cấu trúc tương đương dữ liệu thật.
  // Tên đơn vị lưu không kèm "Phường"/"Xã"; giao diện tự thêm theo loại.
  const insertUnit = async (code: string, kind: string, name: string) =>
    (await db.query<{ id: string }>("insert into units (code, kind, name) values ($1, $2, $3) returning id", [code, kind, name]))[0]!.id;
  const tp = { id: await insertUnit("tp", "thanh_pho", "Thành phố") };
  const xa = { id: await insertUnit("x-thu-nghiem", "xa", "Thử Nghiệm") };

  async function createUser(opts: {
    username: string;
    password: string;
    unitId?: string;
    role?: string;
    mustChange?: boolean;
    disabled?: boolean;
  }) {
    const [u] = await db.query<{ id: string }>(
      `insert into users (username, full_name, unit_id, role, password_hash, must_change_password, disabled)
       values ($1, 'Người Dùng Thử', $2, $3, extensions.crypt($4, extensions.gen_salt('bf', 4)), $5, $6)
       returning id`,
      [
        opts.username,
        opts.unitId ?? xa.id,
        opts.role ?? "can_bo_don_vi",
        opts.password,
        opts.mustChange ?? false,
        opts.disabled ?? false,
      ],
    );
    return u!.id;
  }

  async function call(
    method: string,
    path: string,
    opts: { token?: string; body?: unknown; ip?: string; origin?: string } = {},
  ) {
    const headers: Record<string, string> = { "CF-Connecting-IP": opts.ip ?? "10.0.0.1" };
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (opts.origin) headers.Origin = opts.origin;
    const res = await app.request(path, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = text;
    }
    return { status: res.status, json, headers: res.headers };
  }

  async function login(username: string, password: string, ip?: string) {
    return call("POST", "/auth/login", { body: { username, password }, ip });
  }

  return { app, db, pg, clock, units: { tp: tp.id, xa: xa.id }, createUser, call, login };
}
