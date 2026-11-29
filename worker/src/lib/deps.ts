/**
 * Các cổng tiêm vào ứng dụng. Bản thật dùng khi chạy trên Cloudflare,
 * bản test/phát triển dùng PGlite và Drive giả lập.
 */

/** Bộ thực thi SQL có tham số ($1, $2, ...). */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  /** Chạy nhiều câu trong một giao dịch. */
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

/** Cổng Google Drive. Ticket 01 mới chỉ cần kiểm tra kết nối. */
export interface DriveGateway {
  ping(): Promise<{ ok: boolean; detail?: string }>;
}

export interface Clock {
  now(): Date;
}

export interface Config {
  /** Danh sách nguồn (origin) được phép gọi API. */
  allowedOrigins: string[];
  /** Cho phép mọi http://localhost:<cổng> (chỉ bật khi phát triển). */
  allowLocalhost: boolean;
}

export interface Deps {
  db: Db;
  drive: DriveGateway;
  clock: Clock;
  config: Config;
}

export const systemClock: Clock = { now: () => new Date() };
