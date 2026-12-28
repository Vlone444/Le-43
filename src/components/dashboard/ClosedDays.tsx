"use client";

import { useState } from "react";
import { addDays, formatDayKey, serviceDay } from "@/lib/hours";
import { useDashboard } from "./DashboardShell";
import s from "./dashboard.module.css";

/** Fermetures exceptionnelles : le site n'y propose aucun créneau et prévient les clients une semaine avant. */
export function ClosedDays() {
  const { shop, setShop, orders, now } = useDashboard();
  const today = serviceDay(new Date(now));
  const [day, setDay] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: "close" | "reopen", value: string) => {
    setBusy(true);
    const e = await setShop({ action, day: value });
    setError(e);
    if (!e && action === "close") setDay("");
    setBusy(false);
  };
  /** Commandes déjà payées pour ce jour-là : la fermeture ne les annule pas */
  const planned = (d: string) => orders.filter((o) => ["paid", "preparing", "ready"].includes(o.status) && serviceDay(new Date(o.pickup.at)) === d).length;

  return (
    <>
      <h2 className={s.groupTitle}>Jours de fermeture exceptionnelle</h2>
      <ul className={s.group}>
        {shop.closedDays.map((d) => {
          const n = planned(d);
          return (
            <li key={d} className={s.cell}>
              <div className={s.cellText}>
                <strong className={s.capital}>{formatDayKey(d)}</strong>
                {n > 0 && <small className={s.red}>{n === 1 ? "1 commande déjà payée pour ce jour : préviens le client." : `${n} commandes déjà payées pour ce jour : préviens les clients.`}</small>}
              </div>
              <button type="button" className={s.linkBtn} disabled={busy} onClick={() => run("reopen", d)}>
                Rouvrir
              </button>
            </li>
          );
        })}
        <li>
          <form
            className={`${s.cell} ${s.stack}`}
            onSubmit={(e) => {
              e.preventDefault();
              if (day) run("close", day);
            }}
          >
            <input type="date" className={s.field} aria-label="Jour de fermeture" value={day} min={today} max={addDays(today, 365)} onChange={(e) => setDay(e.target.value)} />
            <button type="submit" className={s.linkBtn} disabled={!day || busy}>
              Fermer ce jour
            </button>
          </form>
        </li>
      </ul>
      <p className={s.foot}>
        {error && <span className={s.red}>{error} </span>}
        Le site ne prend aucune commande pour ces jours et l&apos;annonce une semaine avant. Valable pour tout le restaurant.
      </p>
    </>
  );
}
