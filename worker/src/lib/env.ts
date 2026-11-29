import type { Hono } from "hono";
import type { Deps } from "./deps";

/** Phiên đăng nhập đã kiểm, gắn vào context sau middleware requireSession. */
export interface SessionInfo {
  sessionId: string;
  mfaPassed: boolean;
  user: {
    id: string;
    username: string;
    fullName: string;
    role: Role;
    unitId: string;
    mustChangePassword: boolean;
    totpEnabled: boolean;
  };
}

export type Role = "qtht" | "can_bo_tp" | "qt_don_vi" | "can_bo_don_vi";

export type AppEnv = { Variables: { session: SessionInfo } };
export type App = Hono<AppEnv>;

/** Mỗi mô-đun API tự gắn route của nó vào ứng dụng. */
export type ApiModule = (app: App, deps: Deps) => void;
