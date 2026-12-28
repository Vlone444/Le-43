/**
 * Stockage des commandes.
 *
 * - Sur Cloudflare (liaison `DB` dans wrangler.jsonc) : base D1, voir d1-store.ts.
 * - Ailleurs : fichier JSON, parfait pour un serveur Node avec disque persistant
 *   (VPS, Railway, Render…). ⚠️ Sur Vercel/Netlify le disque n'est pas persistant.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { serviceDay } from "@/lib/hours";
import { D1OrderStore, type D1Like } from "./d1-store";
import type { Order } from "./types";

export interface OrderStore {
  get(id: string): Promise<Order | undefined>;
  /** Commandes créées depuis cette date (par défaut : tout l'historique conservé) */
  list(since?: Date): Promise<Order[]>;
  /** Commandes payées pendant une journée de service (« 2026-12-31 ») */
  listDay(day: string): Promise<Order[]>;
  findByCheckout(checkoutId: string): Promise<Order | undefined>;
  insert(order: Order): Promise<void>;
  /** Mise à jour atomique : `fn` reçoit la commande (et celles des derniers jours) et renvoie la nouvelle version (ou undefined pour ne rien changer). */
  update(id: string, fn: (o: Order, all: Order[]) => Order | undefined): Promise<Order | undefined>;
}

class JsonFileStore implements OrderStore {
  private file: string;
  private cache: Map<string, Order> | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(dir: string) {
    this.file = path.join(dir, "orders.json");
  }

  private async load() {
    if (this.cache) return this.cache;
    try {
      const raw = await fs.readFile(this.file, "utf8");
      const arr = JSON.parse(raw) as Order[];
      this.cache = new Map(arr.map((o) => [o.id, o]));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      this.cache = new Map();
    }
    return this.cache;
  }

  private async persist() {
    const map = await this.load();
    // On ne garde que 60 jours d'historique dans le fichier
    const cutoff = Date.now() - 60 * 86_400_000;
    const arr = [...map.values()].filter((o) => new Date(o.createdAt).getTime() > cutoff);
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(arr, null, 1), "utf8");
    await fs.rename(tmp, this.file);
  }

  /** Sérialise les écritures pour éviter les accès concurrents. */
  private exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.catch(() => undefined);
    return run;
  }

  async get(id: string) {
    return (await this.load()).get(id);
  }

  async list(since?: Date) {
    const all = [...(await this.load()).values()];
    return since ? all.filter((o) => new Date(o.createdAt) > since) : all;
  }

  async listDay(day: string) {
    return (await this.list()).filter((o) => o.paidAt && serviceDay(new Date(o.paidAt)) === day);
  }

  async findByCheckout(checkoutId: string) {
    return (await this.list()).find((o) => o.payment.checkoutId === checkoutId);
  }

  insert(order: Order) {
    return this.exclusive(async () => {
      (await this.load()).set(order.id, order);
      await this.persist();
    });
  }

  update(id: string, fn: (o: Order, all: Order[]) => Order | undefined) {
    return this.exclusive(async () => {
      const map = await this.load();
      const current = map.get(id);
      if (!current) return undefined;
      const next = fn(structuredClone(current), [...map.values()]);
      if (!next) return current;
      next.updatedAt = new Date().toISOString();
      map.set(id, next);
      await this.persist();
      return next;
    });
  }
}

const globalForStore = globalThis as unknown as { __le43Store?: OrderStore };

/** Base D1 si le site tourne sur Cloudflare avec la liaison `DB`, sinon rien. */
export function d1Binding(): D1Like | undefined {
  try {
    return (getCloudflareContext().env as unknown as { DB?: D1Like }).DB;
  } catch {
    return undefined; // pas sur Cloudflare (next dev, next start, Vercel…)
  }
}

/** Dossier des fichiers de données, hors Cloudflare. */
export function dataDir() {
  // Sur Vercel, seul /tmp est inscriptible (et non partagé entre instances) : solution
  // provisoire pour les essais, en attendant la base de données (Supabase).
  const dir = process.env.DATA_DIR || (process.env.VERCEL ? "/tmp/le43" : ".data");
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), dir);
}

export function getStore(): OrderStore {
  const db = d1Binding();
  if (db) return new D1OrderStore(db);
  if (!globalForStore.__le43Store) {
    globalForStore.__le43Store = new JsonFileStore(dataDir());
  }
  return globalForStore.__le43Store;
}

/** Où sont enregistrées les commandes (pour la page de diagnostic). */
export function storeKind(): "d1" | "fichier" {
  return d1Binding() ? "d1" : "fichier";
}
