"use client";

import { useState } from "react";
import { openStatus } from "@/lib/hours";
import { isPaused } from "@/lib/shop/state";
import { useDashboard } from "./DashboardShell";
import { Icon } from "./icons";
import s from "./dashboard.module.css";

const CHOICES = [
  { value: "30", label: "30 min" },
  { value: "60", label: "1 heure" },
  { value: "tomorrow", label: "Jusqu'à demain" },
] as const;

/** Le site prend-il des commandes ? Et de quoi les mettre en pause. En pause, c'est le bandeau du haut qui l'indique, sur tous les onglets. */
export function PauseBar() {
  const { shop, setShop, loaded, now } = useDashboard();
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const at = new Date(now);
  if (!loaded || isPaused(shop, at)) return null;
  const { open, label } = openStatus(at, shop.closedDays);

  return (
    <section className={s.pauseBar} aria-label="Commandes du site">
      <p>
        <i className={open ? s.green : s.orange} aria-hidden="true" />
        <span>
          <strong>{choosing ? "Arrêter les commandes pendant…" : open ? "Le site prend les commandes" : "Le site prend les commandes à l'avance"}</strong>
          <small className={error ? s.red : ""}>{error ?? label}</small>
        </span>
      </p>
      <div>
        {choosing ? (
          <>
            {CHOICES.map((c) => (
              <button
                key={c.value}
                type="button"
                className={s.secondary}
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError(await setShop({ action: "pause", for: c.value }));
                  setBusy(false);
                  setChoosing(false);
                }}
              >
                {c.label}
              </button>
            ))}
            <button type="button" className={s.linkBtn} onClick={() => setChoosing(false)}>
              Retour
            </button>
          </>
        ) : (
          <button type="button" className={s.secondary} onClick={() => setChoosing(true)}>
            <Icon name="pause" />
            Mettre en pause
          </button>
        )}
      </div>
    </section>
  );
}
