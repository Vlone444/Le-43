/**
 * Enregistrement de l'état du restaurant : base D1 sur Cloudflare, fichier shop.json ailleurs.
 * Une ligne par réglage (« pause », « closed:<jour> », « out:<clé> ») : deux tablettes qui changent
 * deux produits au même moment ne s'effacent pas l'une l'autre.
 */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { serviceDay } from "@/lib/hours";
import { d1Binding, dataDir } from "@/lib/orders/store";
import type { ShopState } from "./state";

const SCHEMA = "CREATE TABLE IF NOT EXISTS shop_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)";
let schemaReady: Promise<unknown> | null = null;

async function db() {
  const d1 = d1Binding();
  if (!d1) return null;
  schemaReady ??= d1
    .prepare(SCHEMA)
    .run()
    .catch((e) => {
      schemaReady = null;
      throw e;
    });
  await schemaReady;
  return d1;
}

const file = () => path.join(dataDir(), "shop.json");
let queue: Promise<unknown> = Promise.resolve();

async function readRows(): Promise<Record<string, string>> {
  try {
    return JSON.parse(await fs.readFile(file(), "utf8"));
  } catch {
    return {};
  }
}

export async function getShop(): Promise<ShopState> {
  const d1 = await db();
  const rows = d1
    ? (await d1.prepare("SELECT key, value FROM shop_settings").all<{ key: string; value: string }>()).results.map((r) => [r.key, r.value] as const)
    : Object.entries(await readRows());
  const today = serviceDay(new Date());
  const names = (prefix: string) => rows.filter(([k]) => k.startsWith(prefix)).map(([k]) => k.slice(prefix.length));
  const pause = rows.find(([k]) => k === "pause")?.[1];
  return {
    pausedUntil: pause && new Date(pause) > new Date() ? pause : null,
    closedDays: names("closed:")
      .filter((d) => d >= today)
      .sort(),
    out: names("out:").sort(),
  };
}

/** Enregistre un réglage ; `null` l'efface. */
export const setShopValue = (key: string, value: string | null) => setValues([key], value);

/** Coupe ou remet en vente plusieurs articles d'un coup : tous, ou aucun si l'enregistrement échoue. */
export const setStock = (keys: string[], out: boolean) => setValues(keys.map((k) => `out:${k}`), out ? "1" : null);

async function setValues(keys: string[], value: string | null) {
  const d1 = await db();
  if (!d1) {
    const run = queue.then(async () => {
      const rows = await readRows();
      for (const key of keys)
        if (value === null) delete rows[key];
        else rows[key] = value;
      await fs.mkdir(dataDir(), { recursive: true });
      await fs.writeFile(file(), JSON.stringify(rows, null, 1), "utf8");
    });
    queue = run.catch(() => undefined);
    return run;
  }
  // Une seule requête pour toute la liste (json_each) : D1 l'applique en entier ou pas du tout
  const list = JSON.stringify(keys);
  if (value === null) await d1.prepare("DELETE FROM shop_settings WHERE key IN (SELECT value FROM json_each(?))").bind(list).run();
  else
    await d1
      .prepare("INSERT INTO shop_settings (key, value, updated_at) SELECT value, ?2, ?3 FROM json_each(?1) WHERE true ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
      .bind(list, value, new Date().toISOString())
      .run();
}
