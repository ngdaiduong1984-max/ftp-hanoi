/** Gọi API của Worker. Token phiên lưu ở sessionStorage: đóng trình duyệt là mất phiên. */

/** Địa chỉ API do vite.config.ts đặt lúc build (bắt buộc ở production). */
export const API_URL = import.meta.env.VITE_API_URL as string;
const TOKEN_KEY = "kho.session";

export function getToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* trình duyệt chặn lưu trữ: phiên chỉ sống trong bộ nhớ */
  }
}

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();
/** Đăng ký nhận báo khi phiên hết hạn (401) để đưa về trang đăng nhập. */
export function onUnauthorized(fn: Listener) {
  unauthorizedListeners.add(fn);
  return () => {
    unauthorizedListeners.delete(fn);
  };
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiRequestError(0, "NETWORK", "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = data?.error ?? {};
    const { code = "HTTP_" + res.status, message = "Có lỗi xảy ra. Vui lòng thử lại.", ...extra } = err;
    if (res.status === 401 && path !== "/auth/login") unauthorizedListeners.forEach((fn) => fn());
    throw new ApiRequestError(res.status, code, message, extra);
  }
  return data as T;
}
