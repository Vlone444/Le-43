"use client";

import { useEffect, useState } from "react";
import { useDashboard } from "./DashboardShell";
import s from "./dashboard.module.css";

/** Réglages de l'appareil (mémorisés sur cette tablette / ce PC uniquement). */
export function Settings() {
  const d = useDashboard();
  const [perm, setPerm] = useState<NotificationPermission | "absent" | null>(null);
  useEffect(() => setPerm("Notification" in window ? Notification.permission : "absent"), []);

  return (
    <div className={s.narrow}>
      <h1 className={s.title}>Réglages</h1>

      <h2 className={s.groupTitle}>Nouvelles commandes</h2>
      <ul className={s.group}>
        <Toggle label="Son" detail="Sonne jusqu'à ce que la commande soit acceptée." on={d.soundOn} onChange={d.toggleSound} />
        <Toggle label="Impression automatique" detail="Imprime un ticket à chaque commande, sur l'imprimante de cet appareil." on={d.autoPrint} onChange={d.toggleAutoPrint} />
        <li className={s.cell}>
          <div className={s.cellText}>
            <strong>Notifications de cet appareil</strong>
            <small>
              {perm === "granted"
                ? "Activées quand le dashboard est en arrière-plan."
                : perm === "denied"
                  ? "Bloquées : à autoriser dans les réglages du navigateur."
                  : perm === "absent"
                    ? "Non disponibles sur ce navigateur."
                    : "Prévient aussi quand le dashboard est en arrière-plan."}
            </small>
          </div>
          {perm === "default" && (
            <button type="button" className={s.linkBtn} onClick={() => Notification.requestPermission().then(setPerm)}>
              Autoriser
            </button>
          )}
        </li>
      </ul>
      <p className={s.foot}>Ces réglages ne concernent que cet appareil.</p>

      <ul className={s.group}>
        <li>
          <button type="button" className={s.cellBtn} onClick={d.testAlarm}>
            Tester l&apos;alarme
          </button>
        </li>
      </ul>

      <ul className={s.group}>
        <li>
          <button type="button" className={`${s.cellBtn} ${s.red}`} onClick={d.logout}>
            Se déconnecter
          </button>
        </li>
      </ul>
    </div>
  );
}

function Toggle({ label, detail, on, onChange }: { label: string; detail: string; on: boolean; onChange: () => void }) {
  return (
    <li>
      <button type="button" role="switch" aria-checked={on} className={s.cell} onClick={onChange}>
        <span className={s.cellText}>
          <strong>{label}</strong>
          <small>{detail}</small>
        </span>
        <span className={s.switch} aria-hidden="true" />
      </button>
    </li>
  );
}
