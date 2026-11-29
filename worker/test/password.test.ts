import { describe, expect, it } from "vitest";
import { setup } from "./helpers";

async function firstLogin() {
  const t = await setup();
  await t.createUser({ username: "x-thu-nghiem.vana", password: "TamThoi2026", mustChange: true });
  const res = await t.login("x-thu-nghiem.vana", "TamThoi2026");
  const token = res.json.token as string;
  const change = (currentPassword: string, newPassword: string, tk = token) =>
    t.call("POST", "/auth/change-password", { token: tk, body: { currentPassword, newPassword } });
  return { t, res, token, change };
}

describe("Đổi mật khẩu", () => {
  it("đăng nhập lần đầu báo phải đổi mật khẩu tạm", async () => {
    const { res, t, token } = await firstLogin();
    expect(res.json.mustChangePassword).toBe(true);
    const me = await t.call("GET", "/auth/me", { token });
    expect(me.json.user.mustChangePassword).toBe(true);
  });

  it("đổi thành công thì gỡ cờ bắt đổi, đăng nhập bằng mật khẩu mới được, mật khẩu cũ thì không", async () => {
    const { t, token, change } = await firstLogin();
    const r = await change("TamThoi2026", "MoiHon2026x");
    expect(r.status).toBe(200);
    expect((await t.call("GET", "/auth/me", { token })).json.user.mustChangePassword).toBe(false);
    expect((await t.login("x-thu-nghiem.vana", "TamThoi2026")).status).toBe(401);
    expect((await t.login("x-thu-nghiem.vana", "MoiHon2026x")).status).toBe(200);
  });

  it("sai mật khẩu hiện tại thì không đổi được", async () => {
    const { change } = await firstLogin();
    const r = await change("SaiRoi2026", "MoiHon2026x");
    expect(r.status).toBe(400);
    expect(r.json.error.code).toBe("WRONG_CURRENT_PASSWORD");
  });

  it.each([
    ["ngắn hơn 10 ký tự", "Ngan2026"],
    ["không có chữ số", "KhongCoChuSo"],
    ["không có chữ cái", "12345678901"],
    ["chứa tên đăng nhập", "vana2026abcd"],
    ["trùng mật khẩu hiện tại", "TamThoi2026"],
  ])("từ chối mật khẩu mới %s", async (_label, pw) => {
    const { change } = await firstLogin();
    const r = await change("TamThoi2026", pw);
    expect(r.status).toBe(400);
    expect(r.json.error.code).toBe("WEAK_PASSWORD");
  });

  it("đổi mật khẩu thì huỷ các phiên khác, giữ phiên hiện tại", async () => {
    const { t, token, change } = await firstLogin();
    const other = (await t.login("x-thu-nghiem.vana", "TamThoi2026", "10.0.0.9")).json.token;
    await change("TamThoi2026", "MoiHon2026x");
    expect((await t.call("GET", "/auth/me", { token })).status).toBe(200);
    expect((await t.call("GET", "/auth/me", { token: other })).status).toBe(401);
  });

  it("thử sai mật khẩu hiện tại quá 10 lần trong 15 phút thì bị chặn tạm", async () => {
    const { change } = await firstLogin();
    for (let i = 0; i < 10; i++) expect((await change("SaiRoi2026", "MoiHon2026x")).status).toBe(400);
    const r = await change("TamThoi2026", "MoiHon2026x");
    expect(r.status).toBe(429);
  });

  it("từ chối mật khẩu dài quá 72 byte (giới hạn của bcrypt)", async () => {
    const { change } = await firstLogin();
    const r = await change("TamThoi2026", "Mật khẩu rất dài có dấu tiếng Việt đầy đủ 2026 ạ ạ ạ");
    expect(r.status).toBe(400);
    expect(r.json.error.code).toBe("WEAK_PASSWORD");
  });
});
