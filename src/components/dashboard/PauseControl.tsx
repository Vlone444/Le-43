"use client";

import { useState } from "react";
import { openStatus } from "@/lib/hours";
import { isPaused, resumeLabel } from "@/lib/shop/state";
import { useDashboard, type ShopAction } from "./DashboardShell";
import s from "./dashboard.module.css";

const CHOICES = [
  { value: "30", label: "30 min" },
  { value: "60", label: "1 heure" },
  { value: "tomorrow", label: "Jusqu'à demain" },
] as const;

/** Met en pause les commandes du site. Un appui suffit : le bandeau du haut le rappelle sur tous les onglets et permet de reprendre. */
export function PauseControl() {
  const { shop, setShop, loaded, now } = useDashboard();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const at = new Date(now);
  const paused = isPaused(shop, at);

  const run = async (a: ShopAction) => {
    setBusy(true);
    setError(await setShop(a));
    setBusy(false);
  };

  return (
    <section>
      <h2 className={s.groupTitle}>Mettre les commandes en pause</h2>
      <div className={s.group}>
        <div className={s.cell}>
          <div className={s.cellText} role="status">
            <strong>{!loaded ? "Vérification…" : paused ? "Commandes en pause" : "Le site prend les commandes"}</strong>
            {loaded && <small>{paused ? `Reprise ${resumeLabel(shop.pausedUntil!, at)}.` : openStatus(at, shop.closedDays).label}</small>}
          </div>
          {paused && (
            <button type="button" className={s.primary} disabled={busy} onClick={() => run({ action: "resume" })}>
              Reprendre
            </button>
          )}
        </div>
        {!paused && (
          <div className={s.pauseChoices}>
            {CHOICES.map((c) => (
              <button key={c.value} type="button" className={s.secondary} disabled={busy || !loaded} onClick={() => run({ action: "pause", for: c.value })}>
                {c.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className={s.foot}>
        {error && <span className={s.red}>{error} </span>}
        Personne ne peut commander sur le site pendant la pause. Un client déjà sur la page de paiement peut finir de payer.
      </p>
    </section>
  );
}
