import { Hono } from "hono";
import { cors } from "hono/cors";
import type { Deps } from "./lib/deps";
import type { AppEnv } from "./lib/env";
import { ApiError } from "./lib/errors";
import { modules } from "./modules";

export function isAllowedOrigin(origin: string, deps: Deps): boolean {
  if (deps.config.allowedOrigins.includes(origin)) return true;
  return deps.config.allowLocalhost && /^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/.test(origin);
}

export function createApp(deps: Deps) {
  const app = new Hono<AppEnv>();

  app.use(
    "*",
    cors({
      origin: (origin) => (origin && isAllowedOrigin(origin, deps) ? origin : null),
      allowHeaders: ["Authorization", "Content-Type"],
      allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      maxAge: 600,
    }),
  );

  app.onError((err, c) => {
    if (err instanceof ApiError) {
      return c.json({ error: { code: err.code, message: err.message, ...err.extra } }, err.status);
    }
    console.error(err);
    return c.json({ error: { code: "INTERNAL", message: "Lỗi hệ thống. Vui lòng thử lại sau." } }, 500);
  });

  app.notFound((c) => c.json({ error: { code: "NOT_FOUND", message: "Không tìm thấy." } }, 404));

  for (const mount of modules) mount(app, deps);

  return app;
}
