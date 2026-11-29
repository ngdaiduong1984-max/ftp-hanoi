import type { ContentfulStatusCode } from "hono/utils/http-status";

/** Lỗi trả về client dạng {error: {code, message}}; message viết tiếng Việt. */
export class ApiError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    message: string,
    readonly extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const notFound = () => new ApiError(404, "NOT_FOUND", "Không tìm thấy hoặc anh/chị không có quyền truy cập.");
export const badRequest = (message: string) => new ApiError(400, "BAD_REQUEST", message);
export const unauthorized = (message = "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.") =>
  new ApiError(401, "UNAUTHORIZED", message);
