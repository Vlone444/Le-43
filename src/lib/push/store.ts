/** Appareils de l'équipe à prévenir (un par navigateur). Base D1 sur Cloudflare, fichier push.json ailleurs. */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { d1Binding, dataDir } from "@/lib/orders/store";

export type PushDevice = {
  endpoint: string;
  /** Clés du navigateur (base64url) : le contenu de l'alerte est chiffré pour cet appareil seulement */
  keys: { p256dh: string; auth: string };
  /** Adresse du site au moment de l'activation : identifie l'expéditeur auprès du service de notifications */
  origin: string;
  /** Dernière alerte envoyée à cet appareil */
  sentAt?: string;
  /** Dernière alerte que l'appareil a confirmé avoir reçue (public/push-sw.js) */
  seenAt?: string;
};

/** Délai laissé à un appareil pour confirmer une alerte */
const CONFIRM_MS = 20_000;

/**
 * Une alerte acceptée par Apple ou Google mais jamais confirmée : le lien avec l'appareil est sans doute mort.
 * Ne juge que les appareils qui ont déjà confirmé une fois : un iPhone peut afficher l'alerte lui-même sans jamais
 * lancer push-sw.js, et son silence ne prouve alors rien.
 */
export const missedLast = (d: PushDevice, now = Date.now()) => !!d.sentAt && !!d.seenAt && d.seenAt < d.sentAt && now - new Date(d.sentAt).getTime() > CONFIRM_MS;

export const MAX_DEVICES = 30;

const SCHEMA = "CREATE TABLE IF NOT EXISTS push_devices (endpoint TEXT PRIMARY KEY, created_at TEXT NOT NULL, data TEXT NOT NULL)";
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

const file = () => path.join(dataDir(), "push.json");

async function readFile(): Promise<PushDevice[]> {
  try {
    return JSON.parse(await fs.readFile(file(), "utf8"));
  } catch {
    return [];
  }
}

async function writeFile(devices: PushDevice[]) {
  await fs.mkdir(dataDir(), { recursive: true });
  await fs.writeFile(file(), JSON.stringify(devices, null, 1), "utf8");
}

export async function listDevices(): Promise<PushDevice[]> {
  const d1 = await db();
  if (!d1) return readFile();
  const { results } = await d1.prepare("SELECT data FROM push_devices ORDER BY created_at DESC LIMIT ?").bind(MAX_DEVICES).all<{ data: string }>();
  return results.map((r) => JSON.parse(r.data) as PushDevice);
}

export async function saveDevice(device: PushDevice) {
  const d1 = await db();
  if (!d1) {
    const all = await readFile();
    return writeFile([{ ...all.find((d) => d.endpoint === device.endpoint), ...device }, ...all.filter((d) => d.endpoint !== device.endpoint)].slice(0, MAX_DEVICES));
  }
  await d1
    .prepare("INSERT INTO push_devices (endpoint, created_at, data) VALUES (?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET data = json_patch(push_devices.data, excluded.data)")
    .bind(device.endpoint, new Date().toISOString(), JSON.stringify(device))
    .run();
}

export async function removeDevice(endpoint: string) {
  const d1 = await db();
  if (!d1) return writeFile((await readFile()).filter((d) => d.endpoint !== endpoint));
  await d1.prepare("DELETE FROM push_devices WHERE endpoint = ?").bind(endpoint).run();
}

export async function getDevice(endpoint: string): Promise<PushDevice | null> {
  const d1 = await db();
  if (!d1) return (await readFile()).find((d) => d.endpoint === endpoint) ?? null;
  const row = await d1.prepare("SELECT data FROM push_devices WHERE endpoint = ?").bind(endpoint).first<{ data: string }>();
  return row && (JSON.parse(row.data) as PushDevice);
}

/** Note l'heure d'un envoi (`sentAt`) ou d'une confirmation (`seenAt`). Un appareil inconnu est ignoré. */
export async function stampDevices(field: "sentAt" | "seenAt", endpoints: string[], at = new Date().toISOString()) {
  if (!endpoints.length) return;
  const d1 = await db();
  if (!d1) return writeFile((await readFile()).map((d) => (endpoints.includes(d.endpoint) ? { ...d, [field]: at } : d)));
  await d1
    .prepare("UPDATE push_devices SET data = json_set(data, ?, ?) WHERE endpoint IN (SELECT value FROM json_each(?))")
    .bind(`$.${field}`, at, JSON.stringify(endpoints))
    .run();
}

/** Attend qu'au moins un appareil confirme une alerte envoyée après `since`. */
export async function confirmedSince(since: string, waitMs: number) {
  for (const end = Date.now() + waitMs; ; ) {
    await new Promise((r) => setTimeout(r, 2_500));
    if ((await listDevices()).some((d) => (d.seenAt ?? "") >= since)) return true;
    if (Date.now() >= end) return false;
  }
}
