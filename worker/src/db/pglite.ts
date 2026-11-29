import { PGlite, type Transaction } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Db } from "../lib/deps";

/** Chỉ dùng cho test và máy phát triển (Node). */

type Runner = PGlite | Transaction;

function wrap(pg: Runner): Db {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      const res = await pg.query<T>(text, params);
      return res.rows;
    },
    async tx<T>(fn: (db: Db) => Promise<T>) {
      if (!("transaction" in pg)) return fn(wrap(pg));
      return pg.transaction((t) => fn(wrap(t)));
    },
  };
}

const MIGRATIONS_DIR = join(import.meta.dirname, "../../../supabase/migrations");

/** Tạo Postgres trong bộ nhớ và áp toàn bộ migration của kho theo thứ tự tên. */
export async function createPgliteDb(dataDir?: string): Promise<{ db: Db; pg: PGlite }> {
  const pg = await PGlite.create({ dataDir, extensions: { pgcrypto } });
  // Bảng theo dõi migration chỉ có ở PGlite; trên Supabase dùng `supabase db push`.
  await pg.exec("create table if not exists _pglite_migrations (name text primary key)");
  const done = new Set(
    (await pg.query<{ name: string }>("select name from _pglite_migrations")).rows.map((r) => r.name),
  );
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    await pg.exec(readFileSync(join(MIGRATIONS_DIR, f), "utf8"));
    await pg.query("insert into _pglite_migrations (name) values ($1)", [f]);
  }
  return { db: wrap(pg), pg };
}
