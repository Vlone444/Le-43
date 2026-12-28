"use client";

import { useEffect, useState } from "react";
import { isIOS } from "@/lib/device";
import { ClosedDays } from "./ClosedDays";
import { useDashboard } from "./DashboardShell";
import type { PushState, PushTest } from "./usePush";
import s from "./dashboard.module.css";

const PUSH_HELP: Record<Exclude<PushState, "on" | "off">, string> = {
  checking: "Vérification…",
  unsupported: "Non disponibles sur ce navigateur : essaie avec Chrome.",
  install: "Impossible dans un onglet sur iPhone : bouton Partager, puis « Sur l'écran d'accueil ». Ouvre ensuite l'icône « Le 43 » et reviens ici.",
  blocked: "Bloquées : autorise-les pour ce site dans les réglages du navigateur, puis recharge la page.",
};

const TEST_RESULT: Record<NonNullable<PushTest>, string> = {
  sending: "Elle arrive dans une dizaine de secondes.",
  received: "Cet appareil l'a bien reçue. Rien vu à l'écran ? Regarde le mode Ne pas déranger, puis Réglages du téléphone › Notifications › Le 43.",
  sent: "L'essai est parti. Rien vu à l'écran ? Regarde le mode Ne pas déranger, puis Réglages du téléphone › Notifications › Le 43. Sinon, coupe et réactive les notifications ici.",
  lost: "Cet appareil n'a pas répondu. Le lien vient d'être recréé : refais l'essai.",
};

/** Réglages du restaurant (communs à tous) puis de l'appareil (mémorisés sur cette tablette / ce PC uniquement). */
export function Settings() {
  const d = useDashboard();
  const { push } = d;
  const [ios, setIos] = useState(false);
  useEffect(() => setIos(isIOS()), []);

  return (
    <div className={s.narrow}>
      <h1 className={s.title}>Réglages</h1>

      <ClosedDays />

      <h2 className={s.groupTitle}>Nouvelles commandes, sur cet appareil</h2>
      <ul className={s.group}>
        <Toggle label="Son" detail="Sonne jusqu'à ce que la commande soit acceptée." on={d.soundOn} onChange={d.toggleSound} />
        {ios ? (
          <li className={s.cell}>
            <div className={s.cellText}>
              <strong>Impression automatique</strong>
              <small>Impossible sur iPhone et iPad : Apple exige un appui. Menu « ⋯ » du ticket, puis « Imprimer le ticket ».</small>
            </div>
          </li>
        ) : (
          <Toggle label="Impression automatique" detail="Imprime un ticket à chaque commande, sur l'imprimante de cet appareil." on={d.autoPrint} onChange={d.toggleAutoPrint} />
        )}
        {push.state === "on" || push.state === "off" ? (
          <Toggle
            label="Notifications sur cet appareil"
            detail="Prévient à chaque commande, même navigateur fermé ou téléphone verrouillé."
            on={push.state === "on"}
            onChange={push.state === "on" ? push.disable : push.enable}
          />
        ) : (
          <li className={s.cell}>
            <div className={s.cellText}>
              <strong>Notifications sur cet appareil</strong>
              <small>{PUSH_HELP[push.state]}</small>
            </div>
          </li>
        )}
      </ul>
      <p className={s.foot}>
        {push.error ? <span className={s.red}>{push.error} </span> : null}
        Ces réglages ne concernent que cet appareil.
      </p>

      <ul className={s.group}>
        <li>
          <button type="button" className={s.cellBtn} onClick={d.testAlarm}>
            Tester l&apos;alarme
          </button>
        </li>
        {push.state === "on" && (
          <li>
            <button type="button" className={s.cellBtn} onClick={push.runTest} disabled={push.test === "sending"}>
              {push.test === "sending" ? "Verrouille ton téléphone…" : "Tester la notification"}
            </button>
          </li>
        )}
      </ul>
      <p role="status" className={push.test ? `${s.foot} ${push.test === "lost" ? s.red : ""}` : "sr-only"}>
        {push.test && TEST_RESULT[push.test]}
      </p>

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
