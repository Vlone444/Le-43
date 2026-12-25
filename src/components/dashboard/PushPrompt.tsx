"use client";

import { useEffect, useState } from "react";
import type { usePush } from "./usePush";
import s from "./dashboard.module.css";

const LATER_KEY = "le43-push-later";

/** Bandeau visible sur tous les onglets tant que cet appareil ne reçoit pas les notifications. */
export function PushPrompt({ push }: { push: ReturnType<typeof usePush> }) {
  const [later, setLater] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    try {
      setLater(localStorage.getItem(LATER_KEY) === "1");
    } catch {
      setLater(false);
    }
  }, []);
  if (later || (push.state !== "off" && push.state !== "install")) return null;

  return (
    <section className={s.prompt} aria-label="Notifications">
      <strong>{push.state === "install" ? "Cet iPhone ne reçoit pas encore les commandes" : "Cet appareil ne reçoit pas encore les commandes"}</strong>
      {push.state === "install" ? (
        <>
          <p>Apple bloque les notifications dans un onglet. Il faut passer par l&apos;écran d&apos;accueil :</p>
          <ol>
            <li>Touche le bouton Partager du navigateur (carré avec une flèche vers le haut).</li>
            <li>Choisis «&nbsp;Sur l&apos;écran d&apos;accueil&nbsp;», puis «&nbsp;Ajouter&nbsp;».</li>
            <li>Ferme cette page et ouvre l&apos;icône «&nbsp;Le 43&nbsp;» : le bouton «&nbsp;Activer&nbsp;» t&apos;y attend.</li>
          </ol>
        </>
      ) : (
        <p>Active les notifications pour être prévenu même quand le téléphone est verrouillé.</p>
      )}
      {push.error && (
        <p className={s.red} role="alert">
          {push.error}
        </p>
      )}
      <div>
        {push.state === "off" && (
          <button
            type="button"
            className={s.primary}
            disabled={busy}
            onClick={() => {
              setBusy(true);
              push.enable().finally(() => setBusy(false));
            }}
          >
            {busy ? "Activation…" : "Activer les notifications"}
          </button>
        )}
        <button
          type="button"
          className={s.linkBtn}
          onClick={() => {
            try {
              localStorage.setItem(LATER_KEY, "1");
            } catch {}
            setLater(true);
          }}
        >
          Pas sur cet appareil
        </button>
      </div>
    </section>
  );
}
