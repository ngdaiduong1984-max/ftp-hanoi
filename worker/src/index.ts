import { createApp } from "./app";
import { createPostgresDb } from "./db/postgres";
import { systemClock, type Deps, type DriveGateway } from "./lib/deps";

export interface Env {
  /** Cloudflare Hyperdrive trỏ tới Postgres của Supabase. */
  HYPERDRIVE: Hyperdrive;
  /** Danh sách nguồn được phép, cách nhau bởi dấu phẩy. */
  ALLOWED_ORIGINS: string;
}

/** Cổng Drive thật được nối ở ticket 02. */
const driveNotConfigured: DriveGateway = {
  ping: async () => ({ ok: false, detail: "Chưa cấu hình kết nối Google Drive." }),
};

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { db, close } = createPostgresDb(env.HYPERDRIVE.connectionString);
    const deps: Deps = {
      db,
      drive: driveNotConfigured,
      clock: systemClock,
      config: {
        allowedOrigins: env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean),
        allowLocalhost: false,
      },
    };
    try {
      return await createApp(deps).fetch(request, env, ctx);
    } finally {
      ctx.waitUntil(close());
    }
  },
} satisfies ExportedHandler<Env>;
