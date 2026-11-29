import postgres from "postgres";
import type { Db } from "../lib/deps";

type Sql = postgres.Sql | postgres.TransactionSql;

function wrap(sql: Sql): Db {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      const rows = await sql.unsafe(text, params as postgres.ParameterOrJSON<never>[]);
      return rows as unknown as T[];
    },
    async tx<T>(fn: (db: Db) => Promise<T>) {
      if (!("begin" in sql)) return fn(wrap(sql));
      return (await sql.begin((t) => fn(wrap(t)))) as T;
    },
  };
}

/**
 * Db thật: postgres.js qua Cloudflare Hyperdrive.
 * Mỗi lượt gọi Worker tạo một client; Hyperdrive giữ bể kết nối phía sau.
 */
export function createPostgresDb(connectionString: string): { db: Db; close: () => Promise<void> } {
  const sql = postgres(connectionString, {
    max: 5,
    fetch_types: false,
    // int8 mặc định trả về chuỗi: câu SQL tự ép ::int / ::float8 khi cần số.
    transform: { undefined: null },
  });
  return { db: wrap(sql), close: () => sql.end({ timeout: 5 }) };
}
