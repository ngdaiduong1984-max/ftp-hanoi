import type { Db } from "./deps";
import { ApiError } from "./errors";

/**
 * Giới hạn tần suất theo cửa sổ cố định, lưu trong Postgres (Worker không có bộ nhớ dùng chung).
 * Ném 429 khi số lượt trong cửa sổ hiện tại vượt `limit`.
 */
export async function hitRateLimit(
  db: Db,
  now: Date,
  opts: { bucket: string; key: string; limit: number; windowMinutes: number },
): Promise<void> {
  const windowMs = opts.windowMinutes * 60_000;
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  const [row] = await db.query<{ count: number }>(
    `insert into rate_limits (bucket, key, window_start, count) values ($1, $2, $3, 1)
     on conflict (bucket, key, window_start) do update set count = rate_limits.count + 1
     returning count`,
    [opts.bucket, opts.key, windowStart],
  );
  if ((row?.count ?? 0) > opts.limit) {
    throw new ApiError(429, "RATE_LIMITED", "Thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.");
  }
}
