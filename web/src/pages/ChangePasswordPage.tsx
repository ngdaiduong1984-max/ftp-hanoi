import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Alert, Button, PasswordField } from "../components/ui";
import { api, ApiRequestError } from "../lib/api";
import { useSession } from "../lib/session";

/** Dùng cho cả lần đăng nhập đầu (bắt buộc) và đổi chủ động từ menu tài khoản. */
export function ChangePasswordPage() {
  const { me, refresh, logout } = useSession();
  const navigate = useNavigate();
  const forced = !!me?.mustChangePassword;
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (next !== confirm) {
      setError("Hai lần nhập mật khẩu mới chưa khớp nhau.");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/change-password", { body: { currentPassword: current, newPassword: next } });
      setDone(true);
      await refresh();
      if (forced) navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Không đổi được mật khẩu. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  const form = (
    <form onSubmit={submit} className="w-full max-w-sm" noValidate>
      <h2 className="text-[26px] font-semibold tracking-[-0.01em]">
        {forced ? "Đặt mật khẩu của anh/chị" : "Đổi mật khẩu"}
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
        {forced
          ? "Đây là lần đăng nhập đầu. Thay mật khẩu tạm bằng mật khẩu chỉ anh/chị biết."
          : "Sau khi đổi, các thiết bị khác đang đăng nhập tài khoản này sẽ bị đăng xuất."}
      </p>
      <div className="mt-8 space-y-5">
        <PasswordField
          label={forced ? "Mật khẩu tạm" : "Mật khẩu hiện tại"}
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoFocus
        />
        <PasswordField
          label="Mật khẩu mới"
          autoComplete="new-password"
          hint="Ít nhất 10 ký tự, có cả chữ và số, không chứa tên đăng nhập."
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        <PasswordField
          label="Nhập lại mật khẩu mới"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        {error && <Alert>{error}</Alert>}
        {done && !forced && <Alert tone="info">Đã đổi mật khẩu.</Alert>}
        <Button type="submit" busy={busy} className="w-full">
          Đổi mật khẩu
        </Button>
        {forced && (
          <Button type="button" variant="ghost" className="w-full" onClick={() => void logout()}>
            Đăng xuất
          </Button>
        )}
      </div>
    </form>
  );

  if (forced) {
    return <div className="flex min-h-dvh items-center justify-center px-6 py-12">{form}</div>;
  }
  return <div className="px-6 py-10 sm:px-10">{form}</div>;
}
