-- Réglages du restaurant : pause, jours de fermeture, ruptures (créée aussi par le site au premier appel).
CREATE TABLE IF NOT EXISTS shop_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL);
-- Compteurs d'essais du code d'accès (créée aussi par le site au premier appel).
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, reset_at INTEGER NOT NULL);
