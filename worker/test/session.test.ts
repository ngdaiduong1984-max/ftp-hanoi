import { describe, expect, it } from "vitest";
import { setup } from "./helpers";

async function loggedIn() {
  const t = await setup();
  await t.createUser({ username: "x-thu-nghiem.vana", password: "MatKhau2026" });
  const token = (await t.login("x-thu-nghiem.vana", "MatKhau2026")).json.token as string;
  const me = () => t.call("GET", "/auth/me", { token });
  return { t, token, me };
}

describe("Phiên đăng nhập", () => {
  it("không có token hoặc token lạ thì bị từ chối", async () => {
    const t = await setup();
    expect((await t.call("GET", "/auth/me")).status).toBe(401);
    expect((await t.call("GET", "/auth/me", { token: "token-bia" })).status).toBe(401);
  });

  it("phiên hết hạn sau 60 phút không thao tác", async () => {
    const { t, me } = await loggedIn();
    t.clock.advanceMinutes(59);
    expect((await me()).status).toBe(200);
    t.clock.advanceMinutes(59);
    expect((await me()).status).toBe(200); // vẫn hoạt động liên tục
    t.clock.advanceMinutes(61);
    expect((await me()).status).toBe(401);
  });

  it("phiên hết hạn tuyệt đối sau 12 giờ dù vẫn thao tác đều", async () => {
    const { t, me } = await loggedIn();
    for (let i = 0; i < 23; i++) {
      t.clock.advanceMinutes(30);
      expect((await me()).status).toBe(200);
    }
    t.clock.advanceMinutes(31); // 12 giờ 1 phút
    expect((await me()).status).toBe(401);
  });

  it("đăng xuất thì token không dùng lại được", async () => {
    const { t, token, me } = await loggedIn();
    expect((await t.call("POST", "/auth/logout", { token })).status).toBe(200);
    expect((await me()).status).toBe(401);
  });

  it("đăng xuất mọi thiết bị thì huỷ mọi phiên của tài khoản", async () => {
    const { t, token, me } = await loggedIn();
    const other = (await t.login("x-thu-nghiem.vana", "MatKhau2026", "10.0.0.2")).json.token;
    expect((await t.call("POST", "/auth/logout-all", { token })).status).toBe(200);
    expect((await me()).status).toBe(401);
    expect((await t.call("GET", "/auth/me", { token: other })).status).toBe(401);
  });

  it("tài khoản bị vô hiệu thì phiên đang mở mất hiệu lực ngay", async () => {
    const { t, me } = await loggedIn();
    await t.db.query("update users set disabled = true where username = $1", ["x-thu-nghiem.vana"]);
    expect((await me()).status).toBe(401);
  });
});
