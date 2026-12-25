-- Appareils de l'équipe abonnés aux notifications (créée aussi par le site au premier appel).
CREATE TABLE IF NOT EXISTS push_devices (endpoint TEXT PRIMARY KEY, created_at TEXT NOT NULL, data TEXT NOT NULL);
