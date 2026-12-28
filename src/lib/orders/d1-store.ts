/**
 * Stockage des commandes — implémentation Cloudflare D1 (base SQLite gérée par Cloudflare).
 *
 * Utilisée automatiquement quand le site tourne sur Cloudflare avec la liaison `DB`
 * (voir wrangler.jsonc). Chaque commande est une ligne : l'objet complet en JSON,
 * plus quelques colonnes pour chercher vite et éviter les doublons de numéro.
 */
import { addDays, serviceDay } from "@/lib/hours";
import type { OrderStore } from "./store";
import type { Order } from "./types";

/** Le strict nécessaire de l'API D1 (évite d'ajouter les types Cloudflare au projet). */
type D1Result = { results?: unknown[]; meta?: { changes?: number } };
type D1Statement = {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<D1Result>;
};
export type D1Like = { prepare(sql: string): D1Statement; exec(sql: string): Promise<unknown> };

/** Même schéma que migrations/0001_orders.sql (créé aussi au premier appel, par sécurité). */
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0, checkout_id TEXT, paid_day TEXT, number INTEGER, data TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS orders_created ON orders (created_at)",
  "CREATE INDEX IF NOT EXISTS orders_checkout ON orders (checkout_id)",
  "CREATE UNIQUE INDEX IF NOT EXISTS orders_ticket ON orders (paid_day, number) WHERE number IS NOT NULL",
];

/** Historique conservé, comme pour le fichier JSON */
const KEEP_DAYS = 60;
/** Commandes relues pour attribuer un numéro : celles du jour suffisent (un lien de paiement expire en 30 min) */
const RECENT_MS = 2 * 86_400_000;

type Row = { data: string; version: number };

let schemaReady: Promise<void> | null = null;

function columns(o: Order) {
  const paidDay = o.number && o.paidAt ? serviceDay(new Date(o.paidAt)) : null;
  return [o.payment.checkoutId ?? null, paidDay, o.number ?? null, JSON.stringify(o)] as const;
}

export class D1OrderStore implements OrderStore {
  constructor(private db: D1Like) {}

  private ready() {
    if (!schemaReady) {
      schemaReady = (async () => {
        for (const sql of SCHEMA) await this.db.prepare(sql).run();
      })().catch((e) => {
        schemaReady = null;
        throw e;
      });
    }
    return schemaReady;
  }

  async get(id: string) {
    await this.ready();
    const row = await this.db.prepare("SELECT data FROM orders WHERE id = ?").bind(id).first<Row>();
    return row ? (JSON.parse(row.data) as Order) : undefined;
  }

  async list(since = new Date(Date.now() - KEEP_DAYS * 86_400_000)) {
    await this.ready();
    const { results } = await this.db.prepare("SELECT data FROM orders WHERE created_at > ? ORDER BY created_at").bind(since.toISOString()).all<Row>();
    return results.map((r) => JSON.parse(r.data) as Order);
  }

  async listDay(day: string) {
    await this.ready();
    // Le lendemain aussi : avant la journée de service, une commande de 00h30 était classée au jour du calendrier
    const { results } = await this.db.prepare("SELECT data FROM orders WHERE paid_day IN (?, ?)").bind(day, addDays(day, 1)).all<Row>();
    return results.map((r) => JSON.parse(r.data) as Order).filter((o) => o.paidAt && serviceDay(new Date(o.paidAt)) === day);
  }

  async findByCheckout(checkoutId: string) {
    await this.ready();
    const row = await this.db.prepare("SELECT data FROM orders WHERE checkout_id = ?").bind(checkoutId).first<Row>();
    return row ? (JSON.parse(row.data) as Order) : undefined;
  }

  async insert(order: Order) {
    await this.ready();
    await this.db
      .prepare("INSERT INTO orders (id, created_at, version, checkout_id, paid_day, number, data) VALUES (?, ?, 0, ?, ?, ?, ?)")
      .bind(order.id, order.createdAt, ...columns(order))
      .run();
    // Ménage : on ne garde que 60 jours d'historique
    const cutoff = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString();
    await this.db.prepare("DELETE FROM orders WHERE created_at < ?").bind(cutoff).run();
  }

  /**
   * Mise à jour sans perte : on relit la commande, on applique `fn`, puis on n'écrit que si
   * personne ne l'a modifiée entre-temps (numéro de version). Sinon on recommence.
   * L'index unique (jour, numéro) empêche deux tickets payés le même jour d'avoir le même numéro.
   */
  async update(id: string, fn: (o: Order, all: Order[]) => Order | undefined) {
    await this.ready();
    for (let attempt = 0; attempt < 6; attempt++) {
      const row = await this.db.prepare("SELECT data, version FROM orders WHERE id = ?").bind(id).first<Row>();
      if (!row) return undefined;
      const current = JSON.parse(row.data) as Order;
      const next = fn(structuredClone(current), await this.list(new Date(Date.now() - RECENT_MS)));
      if (!next) return current;
      next.updatedAt = new Date().toISOString();
      try {
        const res = await this.db
          // Le jour ne change plus une fois posé : il va de pair avec le numéro déjà donné au client
          .prepare("UPDATE orders SET version = version + 1, checkout_id = ?, paid_day = COALESCE(paid_day, ?), number = ?, data = ? WHERE id = ? AND version = ?")
          .bind(...columns(next), id, row.version)
          .run();
        if (res.meta?.changes) return next;
      } catch (e) {
        // Numéro de ticket déjà pris (deux paiements à la même seconde) : on recalcule
        if (!String(e).includes("UNIQUE")) throw e;
      }
      await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
    }
    throw new Error(`Commande ${id} : mise à jour impossible (trop d'accès simultanés).`);
  }
}
