-- Commandes du site (une ligne par commande, l'objet complet dans `data`).
-- Le site crée aussi ces tables tout seul au premier appel si elles manquent.
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  checkout_id TEXT,
  paid_day TEXT,
  number INTEGER,
  data TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_created ON orders (created_at);
CREATE INDEX IF NOT EXISTS orders_checkout ON orders (checkout_id);
CREATE UNIQUE INDEX IF NOT EXISTS orders_ticket ON orders (paid_day, number) WHERE number IS NOT NULL;
