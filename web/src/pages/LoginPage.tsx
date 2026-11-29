import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Mosaic } from "../components/Mosaic";
import { Alert, Button, PasswordField, TextField } from "../components/ui";
import { api, ApiRequestError } from "../lib/api";
import { useSession } from "../lib/session";

export function LoginPage() {
  const { login } = useSession();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const branding = useQuery({
    queryKey: ["branding"],
    queryFn: () => api<{ orgName: string }>("/public/branding"),
    staleTime: Infinity,
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError("Nhập tên đăng nhập và mật khẩu để tiếp tục.");
      return;
    }
    setBusy(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Không đăng nhập được. Vui lòng thử lại.");
      setPassword("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside className="relative flex flex-col justify-between gap-6 overflow-hidden bg-brand px-6 py-6 sm:gap-10 sm:py-8 text-brand-ink sm:px-10 lg:px-14 lg:py-14">
        <Mosaic className="w-full max-w-[150px] sm:max-w-[360px] lg:max-w-[520px]" />
        <div className="max-w-xl">
          {branding.data?.orgName && (
            <p className="mb-3 text-[15px] font-medium text-brand-ink/85">{branding.data.orgName}</p>
          )}
          <h1 className="text-[26px] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-[44px]">
            Kho dữ liệu số Hà Nội
          </h1>
          <p className="mt-2 max-w-md text-[15px] leading-relaxed text-brand-ink/80 sm:mt-4 sm:text-[17px]">
            Hệ thống lưu trữ, trao đổi dữ liệu TP – xã, phường.
          </p>
        </div>
      </aside>

      <main className="flex items-start justify-center px-6 py-8 sm:px-10 sm:py-12 lg:items-center">
        <form onSubmit={submit} className="w-full max-w-sm" noValidate>
          <h2 className="text-[26px] font-semibold tracking-[-0.01em]">Đăng nhập</h2>
          <p className="mt-2 text-[15px] text-ink-2">Dùng tài khoản do quản trị đơn vị cấp cho anh/chị.</p>

          <div className="mt-8 space-y-5">
            <TextField
              label="Tên đăng nhập"
              placeholder="vd: x-phuc-tho.hungnv"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
            <PasswordField
              label="Mật khẩu"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <Alert>{error}</Alert>}
            <Button type="submit" busy={busy} className="w-full">
              Đăng nhập
            </Button>
          </div>

          <p className="mt-8 text-[13px] leading-relaxed text-ink-3">
            Quên mật khẩu hoặc tài khoản bị khoá: liên hệ quản trị đơn vị để được đặt lại.
          </p>
        </form>
      </main>
    </div>
  );
}
