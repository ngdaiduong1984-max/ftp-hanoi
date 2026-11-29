/**
 * Dữ liệu mẫu cho máy phát triển. TOÀN BỘ là dữ liệu giả (tên người, mật khẩu).
 * Mật khẩu chung của mọi tài khoản mẫu: PhatTrien2026  (chỉ dùng trên máy phát triển).
 * Tài khoản `x-phuc-tho.moi` có cờ bắt đổi mật khẩu để thử luồng đăng nhập lần đầu.
 */
import type { Db } from "../src/lib/deps";

export const DEV_PASSWORD = "PhatTrien2026";

const UNITS = [
  { code: "tp", kind: "thanh_pho", name: "Thành phố", sort: 0 },
  { code: "p-ba-dinh", kind: "phuong", name: "Ba Đình", sort: 3 },
  { code: "x-phuc-tho", kind: "xa", name: "Phúc Thọ", sort: 100 },
];

const USERS = [
  { username: "tp.admin", fullName: "Quản Trị Thử", unit: "tp", role: "qtht", mustChange: false },
  { username: "tp.canbo", fullName: "Cán Bộ Thành Phố Thử", unit: "tp", role: "can_bo_tp", mustChange: false },
  { username: "p-ba-dinh.quantri", fullName: "Quản Trị Phường Thử", unit: "p-ba-dinh", role: "qt_don_vi", mustChange: false },
  { username: "x-phuc-tho.canbo", fullName: "Cán Bộ Xã Thử", unit: "x-phuc-tho", role: "can_bo_don_vi", mustChange: false },
  { username: "x-phuc-tho.moi", fullName: "Cán Bộ Mới Thử", unit: "x-phuc-tho", role: "can_bo_don_vi", mustChange: true },
];

export async function seedDevData(db: Db): Promise<void> {
  for (const u of UNITS) {
    await db.query(
      `insert into units (code, kind, name, sort_order) values ($1, $2, $3, $4) on conflict (code) do nothing`,
      [u.code, u.kind, u.name, u.sort],
    );
  }
  for (const u of USERS) {
    await db.query(
      `insert into users (username, full_name, unit_id, role, password_hash, must_change_password)
       select $1, $2, id, $4, extensions.crypt($5, extensions.gen_salt('bf', 6)), $6 from units where code = $3
       on conflict (username) do nothing`,
      [u.username, u.fullName, u.unit, u.role, DEV_PASSWORD, u.mustChange],
    );
  }
}
