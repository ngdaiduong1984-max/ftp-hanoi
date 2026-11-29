import { describe, expect, it } from "vitest";
import { setup } from "./helpers";

describe("Đăng nhập", () => {
  it("đăng nhập đúng thì nhận phiên và xem được hồ sơ của mình", async () => {
    const t = await setup();
    await t.createUser({ username: "x-thu-nghiem.vana", password: "MatKhau2026" });

    const res = await t.login("x-thu-nghiem.vana", "MatKhau2026");
    expect(res.status).toBe(200);
    expect(typeof res.json.token).toBe("string");

    const me = await t.call("GET", "/auth/me", { token: res.json.token });
    expect(me.status).toBe(200);
    expect(me.json.user).toMatchObject({
      username: "x-thu-nghiem.vana",
      role: "can_bo_don_vi",
      unit: { code: "x-thu-nghiem", kind: "xa", name: "Thử Nghiệm" },
    });
    expect(me.json.user.password_hash).toBeUndefined();
  });

  it("sai mật khẩu và sai tên đăng nhập nhận cùng một thông báo chung", async () => {
    const t = await setup();
    await t.createUser({ username: "x-thu-nghiem.vana", password: "MatKhau2026" });

    const wrongPass = await t.login("x-thu-nghiem.vana", "SaiMatKhau1");
    const noUser = await t.login("x-thu-nghiem.khongco", "SaiMatKhau1");
    expect(wrongPass.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(wrongPass.json).toEqual(noUser.json);
    expect(wrongPass.json.error.message).toMatch(/^Tên đăng nhập hoặc mật khẩu không đúng\./);
  });

  it("sai 5 lần liên tiếp thì khoá 15 phút, kể cả khi nhập đúng; hết 15 phút thì đăng nhập lại được", async () => {
    const t = await setup();
    await t.createUser({ username: "x-thu-nghiem.vana", password: "MatKhau2026" });

    for (let i = 0; i < 5; i++) await t.login("x-thu-nghiem.vana", "SaiMatKhau1");

    // Khi đang khoá, trả đúng thông báo chung như sai mật khẩu để không lộ tài khoản có thật.
    const locked = await t.login("x-thu-nghiem.vana", "MatKhau2026");
    expect(locked.status).toBe(401);
    expect(locked.json.error.code).toBe("INVALID_LOGIN");

    t.clock.advanceMinutes(14);
    expect((await t.login("x-thu-nghiem.vana", "MatKhau2026")).status).toBe(401);

    t.clock.advanceMinutes(2);
    expect((await t.login("x-thu-nghiem.vana", "MatKhau2026")).status).toBe(200);
  });

  it("bắn đồng thời nhiều lượt đoán từ nhiều IP vẫn không đoán quá 5 lần trước khi khoá", async () => {
    const t = await setup();
    await t.createUser({ username: "x-thu-nghiem.vana", password: "MatKhau2026" });
    const attempts = Array.from({ length: 9 }, (_, i) => t.login("x-thu-nghiem.vana", "SaiMatKhau1", `10.2.0.${i}`));
    attempts.push(t.login("x-thu-nghiem.vana", "MatKhau2026", "10.2.0.99"));
    const results = await Promise.all(attempts);
    expect(results.at(-1)!.status).toBe(401);
  });

  it("đăng nhập đúng thì xoá đếm số lần sai", async () => {
    const t = await setup();
    await t.createUser({ username: "x-thu-nghiem.vana", password: "MatKhau2026" });

    for (let i = 0; i < 4; i++) await t.login("x-thu-nghiem.vana", "SaiMatKhau1");
    expect((await t.login("x-thu-nghiem.vana", "MatKhau2026")).status).toBe(200);
    for (let i = 0; i < 4; i++) await t.login("x-thu-nghiem.vana", "SaiMatKhau1");
    expect((await t.login("x-thu-nghiem.vana", "MatKhau2026")).status).toBe(200);
  });

  it("tài khoản bị vô hiệu không đăng nhập được, thông báo như sai mật khẩu", async () => {
    const t = await setup();
    await t.createUser({ username: "x-thu-nghiem.vana", password: "MatKhau2026", disabled: true });
    const res = await t.login("x-thu-nghiem.vana", "MatKhau2026");
    expect(res.status).toBe(401);
    expect(res.json.error.code).toBe("INVALID_LOGIN");
  });
});
