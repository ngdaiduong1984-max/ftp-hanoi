/** Chính sách mật khẩu: trả về lý do từ chối (tiếng Việt) hoặc null nếu đạt. */
export function passwordProblem(password: string, username: string): string | null {
  if (password.length < 10) return "Mật khẩu phải có ít nhất 10 ký tự.";
  // bcrypt chỉ dùng 72 byte đầu; chữ có dấu chiếm 2–3 byte UTF-8.
  if (new TextEncoder().encode(password).length > 72) return "Mật khẩu quá dài (tối đa khoảng 40 ký tự có dấu hoặc 72 ký tự không dấu).";
  if (!/\p{L}/u.test(password)) return "Mật khẩu phải có ít nhất một chữ cái.";
  if (!/\d/.test(password)) return "Mật khẩu phải có ít nhất một chữ số.";
  const lower = password.toLowerCase();
  const personal = username.split(".").slice(1).join(".");
  if (lower.includes(username) || (personal.length >= 3 && lower.includes(personal))) {
    return "Mật khẩu không được chứa tên đăng nhập.";
  }
  return null;
}

/** Số vòng bcrypt cho mật khẩu thật (tính trong Postgres, không tốn CPU của Worker). */
export const BCRYPT_COST = 10;
