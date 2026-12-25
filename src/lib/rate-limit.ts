/** Limiteurs de requêtes. */
import "server-only";
import { d1Binding } from "@/lib/orders/store";

const buckets = new Map<string, number[]>();

/**
 * Limiteur en mémoire, approximatif : Cloudflare fait tourner plusieurs copies du site, chacune avec son compteur.
 * Suffit contre les clics répétés ; pour protéger un code d'accès, utiliser `strictRateLimit`.
 */
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return true;
}

let schemaReady: Promise<unknown> | null = null;

/** Limiteur partagé par toutes les copies du site (base D1). Chaque appel compte pour un essai. */
export async function strictRateLimit(key: string, max: number, windowMs: number) {
  const db = d1Binding();
  if (!db) return rateLimit(key, max, windowMs);
  schemaReady ??= db
    .prepare("CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, reset_at INTEGER NOT NULL)")
    .run()
    .catch((e) => {
      schemaReady = null;
      throw e;
    });
  await schemaReady;
  const now = Date.now();
  // Une seule instruction : deux essais simultanés ne peuvent pas se compter comme un seul
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, hits, reset_at) VALUES (?1, 1, ?2)
       ON CONFLICT (key) DO UPDATE SET
         hits = CASE WHEN reset_at <= ?3 THEN 1 ELSE hits + 1 END,
         reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
       RETURNING hits`,
    )
    .bind(key, now + windowMs, now)
    .first<{ hits: number }>();
  if (row?.hits === 1) await db.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").bind(now).run();
  return (row?.hits ?? 1) <= max;
}

/** Remet le compteur à zéro (connexion réussie). */
export async function clearRateLimit(key: string) {
  buckets.delete(key);
  await d1Binding()?.prepare("DELETE FROM rate_limits WHERE key = ?").bind(key).run();
}

/** Adresse du visiteur. Sur Cloudflare, seul `cf-connecting-ip` est fiable : `x-forwarded-for` peut être falsifié. */
export function clientIp(req: Request) {
  const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0] || "local").trim();
  // IPv6 : un même abonné dispose de tout un bloc /64
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail] = ip.split("::");
  const left = head.split(":").filter(Boolean);
  const right = (tail ?? "").split(":").filter(Boolean);
  const full = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return full.slice(0, 4).join(":");
}
