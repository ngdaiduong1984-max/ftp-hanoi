import { describe, expect, it } from "vitest";
import { ipRateKey } from "../src/lib/audit";
import { setup, WEB_ORIGIN } from "./helpers";

describe("Chặn dò mật khẩu theo IP", () => {
  it("một IP thử quá 20 lần trong 10 phút (trên nhiều tài khoản) thì bị chặn tạm, IP khác vẫn đăng nhập được", async () => {
    const t = await setup();
    await t.createUser({ username: "x-thu-nghiem.vana", password: "MatKhau2026" });
    for (let i = 0; i < 20; i++) {
      const r = await t.login(`x-thu-nghiem.ai${i}`, "SaiMatKhau1", "10.9.9.9");
      expect(r.status).toBe(401);
    }
    const blocked = await t.login("x-thu-nghiem.vana", "MatKhau2026", "10.9.9.9");
    expect(blocked.status).toBe(429);
    expect(blocked.json.error.code).toBe("RATE_LIMITED");

    expect((await t.login("x-thu-nghiem.vana", "MatKhau2026", "10.1.1.1")).status).toBe(200);

    t.clock.advanceMinutes(11);
    expect((await t.login("x-thu-nghiem.vana", "MatKhau2026", "10.9.9.9")).status).toBe(200);
  });
});

describe("CORS", () => {
  it("chỉ trả header cho phép với nguồn web đã cấu hình", async () => {
    const t = await setup();
    const ok = await t.call("POST", "/auth/login", { origin: WEB_ORIGIN, body: { username: "a.b", password: "x" } });
    expect(ok.headers.get("Access-Control-Allow-Origin")).toBe(WEB_ORIGIN);
    const bad = await t.call("POST", "/auth/login", { origin: "https://ke-gian.example", body: { username: "a.b", password: "x" } });
    expect(bad.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});

describe("Khoá giới hạn theo IP", () => {
  it.each([
    ["203.0.113.7", "203.0.113.7"],
    ["2001:db8:85a3:12:aaaa:bbbb:cccc:1", "2001:db8:85a3:12::/64"],
    ["2001:db8:85a3:12::1", "2001:db8:85a3:12::/64"],
    ["2001:db8::1", "2001:db8:0:0::/64"],
    ["2001:DB8:0085:0012:1::2", "2001:db8:85:12::/64"],
  ])("%s → %s", (ip, key) => {
    expect(ipRateKey(ip)).toBe(key);
  });
});

describe("Thông tin trang đăng nhập", () => {
  it("không cần đăng nhập, trả tên cơ quan đã cài đặt (mặc định rỗng)", async () => {
    const t = await setup();
    expect((await t.call("GET", "/public/branding")).json).toEqual({ orgName: "" });
    await t.db.query("insert into settings (key, value) values ('branding', $1::jsonb)", [JSON.stringify({ orgName: "Cơ quan Thử nghiệm" })]);
    expect((await t.call("GET", "/public/branding")).json).toEqual({ orgName: "Cơ quan Thử nghiệm" });
  });
});
