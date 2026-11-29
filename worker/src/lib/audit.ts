import type { Context } from "hono";
import type { Db } from "./deps";

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

/** Khoá giới hạn tần suất theo IP: IPv6 gom theo dải /64 (một máy có thể xoay cả dải). */
export function ipRateKey(ip: string | null): string {
  if (!ip) return "unknown";
  if (!ip.includes(":")) return ip;
  // Bung dạng viết tắt "::" thành đủ 8 nhóm rồi lấy 4 nhóm đầu.
  const [left = "", right] = ip.toLowerCase().split("::");
  const l = left ? left.split(":") : [];
  const r = right ? right.split(":") : [];
  const groups = right === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r];
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

export function requestMeta(c: Context): RequestMeta {
  return {
    ip: c.req.header("CF-Connecting-IP") ?? null,
    userAgent: c.req.header("User-Agent")?.slice(0, 300) ?? null,
  };
}

export interface AuditEntry {
  action: string;
  userId?: string | null;
  unitId?: string | null;
  targetType?: string;
  targetId?: string;
  targetName?: string;
  detail?: Record<string, unknown>;
}

/** Ghi một dòng nhật ký hoạt động. */
export async function audit(db: Db, meta: RequestMeta, e: AuditEntry): Promise<void> {
  await db.query(
    `insert into audit_log (user_id, unit_id, action, target_type, target_id, target_name, detail, ip, user_agent)
     values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)`,
    [
      e.userId ?? null,
      e.unitId ?? null,
      e.action,
      e.targetType ?? null,
      e.targetId ?? null,
      e.targetName ?? null,
      JSON.stringify(e.detail ?? {}),
      meta.ip,
      meta.userAgent,
    ],
  );
}
