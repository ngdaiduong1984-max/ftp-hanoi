import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Route, Routes } from "react-router";
import { AppShell, NAV } from "./components/AppShell";
import "./lib/theme";
import { SessionProvider, useSession } from "./lib/session";
import { ChangePasswordPage } from "./pages/ChangePasswordPage";
import { ComingSoon, HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import "./styles.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

/** Cổng theo trạng thái phiên: chưa đăng nhập → trang đăng nhập; còn mật khẩu tạm → buộc đổi. */
function Gate({ children }: { children: ReactNode }) {
  const { status, me } = useSession();
  if (status === "loading") {
    return (
      <div className="flex min-h-dvh items-center justify-center text-ink-3">
        <Loader2 className="size-6 animate-spin" aria-label="Đang tải" />
      </div>
    );
  }
  if (status === "anonymous" || !me) return <LoginPage />;
  if (me.mustChangePassword) return <ChangePasswordPage />;
  return <>{children}</>;
}

/** Mục thanh bên chưa có trang riêng thì dùng trang "đang xây dựng". */
const IMPLEMENTED = new Set<string>([]);
const PLACEHOLDERS = NAV.flatMap((s) => s.items).filter((it) => !IMPLEMENTED.has(it.to));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <HashRouter>
          <Gate>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<HomePage />} />
                <Route path="doi-mat-khau" element={<ChangePasswordPage />} />
                {PLACEHOLDERS.map((it) => (
                  <Route key={it.to} path={it.to.slice(1)} element={<ComingSoon title={it.label} />} />
                ))}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </Gate>
        </HashRouter>
      </SessionProvider>
    </QueryClientProvider>
  </StrictMode>,
);
