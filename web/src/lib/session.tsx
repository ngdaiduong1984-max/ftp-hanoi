import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, getToken, onUnauthorized, setToken } from "./api";

export type Role = "qtht" | "can_bo_tp" | "qt_don_vi" | "can_bo_don_vi";

export interface Me {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  mustChangePassword: boolean;
  unit: { id: string; code: string; kind: "thanh_pho" | "phong_ban_tp" | "phuong" | "xa"; name: string };
}

export const ROLE_LABEL: Record<Role, string> = {
  qtht: "Quản trị hệ thống",
  can_bo_tp: "Cán bộ Thành phố",
  qt_don_vi: "Quản trị đơn vị",
  can_bo_don_vi: "Cán bộ đơn vị",
};

/** Tên đơn vị có tiền tố loại: "Phường Ba Đình", "Xã Phúc Thọ". */
export function unitTitle(u: Me["unit"]): string {
  if (u.kind === "phuong") return `Phường ${u.name}`;
  if (u.kind === "xa") return `Xã ${u.name}`;
  return u.name;
}

interface SessionState {
  status: "loading" | "anonymous" | "ready";
  me: Me | null;
  login(username: string, password: string): Promise<void>;
  logout(all?: boolean): Promise<void>;
  refresh(): Promise<void>;
}

const Ctx = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [status, setStatus] = useState<SessionState["status"]>(getToken() ? "loading" : "anonymous");

  /** Bỏ phiên ở phía trình duyệt và về trạng thái chưa đăng nhập. */
  const clearSession = useCallback(() => {
    setToken(null);
    setMe(null);
    setStatus("anonymous");
  }, []);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      clearSession();
      return;
    }
    try {
      const r = await api<{ user: Me }>("/auth/me");
      setMe(r.user);
      setStatus("ready");
    } catch {
      clearSession();
    }
  }, [clearSession]);

  useEffect(() => {
    void refresh();
    return onUnauthorized(clearSession);
  }, [refresh, clearSession]);

  const login = useCallback(
    async (username: string, password: string) => {
      const r = await api<{ token: string }>("/auth/login", { body: { username, password } });
      setToken(r.token);
      await refresh();
    },
    [refresh],
  );

  const logout = useCallback(async (all = false) => {
    try {
      await api(all ? "/auth/logout-all" : "/auth/logout", { method: "POST" });
    } catch {
      /* phiên đã hết hạn thì vẫn coi như đăng xuất */
    }
    clearSession();
  }, [clearSession]);

  const value = useMemo(() => ({ status, me, login, logout, refresh }), [status, me, login, logout, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession phải nằm trong SessionProvider");
  return v;
}
