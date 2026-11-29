/**
 * Máy chủ API cho máy phát triển: Node + PGlite (lưu ở worker/.dev-db), Drive giả lập.
 * Chạy: npm run dev:api  → http://localhost:8787
 */
import { serve } from "@hono/node-server";
import { join } from "node:path";
import { createApp } from "../src/app";
import { createPgliteDb } from "../src/db/pglite";
import { systemClock, type Deps } from "../src/lib/deps";
import { seedDevData } from "./seed";

const PORT = Number(process.env.PORT ?? 8787);
const { db } = await createPgliteDb(join(import.meta.dirname, "../.dev-db"));
await seedDevData(db);

const deps: Deps = {
  db,
  drive: { ping: async () => ({ ok: true, detail: "Drive giả lập (máy phát triển)" }) },
  clock: systemClock,
  config: { allowedOrigins: [], allowLocalhost: true },
};

const app = createApp(deps);
// Giả lập header IP mà Cloudflare tự gắn.
serve({
  port: PORT,
  fetch: (req) => {
    const r = new Request(req);
    if (!r.headers.has("CF-Connecting-IP")) r.headers.set("CF-Connecting-IP", "127.0.0.1");
    return app.fetch(r);
  },
});
console.log(`API phát triển: http://localhost:${PORT}`);
