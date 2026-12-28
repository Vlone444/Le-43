"use client";

import { useEffect, useRef, useState } from "react";
import { useShop } from "@/components/shop/ShopProvider";
import { openStatus } from "@/lib/hours";
import s from "./Header.module.css";

function useOpenStatus() {
  const [status, setStatus] = useState<ReturnType<typeof openStatus> | null>(null);
  const { closedDays } = useShop();
  useEffect(() => {
    const update = () => setStatus(openStatus(new Date(), closedDays));
    update();
    const t = window.setInterval(update, 60_000);
    return () => window.clearInterval(t);
  }, [closedDays]);
  return status;
}

/**
 * Panneau « Open / Closed » suspendu (images fournies), choisi à l'heure de Paris.
 * Ce n'est pas un lien : au survol, au clic ou au toucher, il affiche seulement
 * l'info en français (ex. « Fermé · ouvre demain à 12h »).
 * Rendu après montage pour éviter tout décalage d'hydratation.
 */
export function OpenSign() {
  const status = useOpenStatus();
  const [shown, setShown] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);

  // Sur mobile (pas de survol) : l'info reste 3 s, ou jusqu'au toucher suivant ailleurs
  useEffect(() => {
    if (!shown) return;
    const t = window.setTimeout(() => setShown(false), 3000);
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setShown(false);
    };
    document.addEventListener("pointerdown", away);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("pointerdown", away);
    };
  }, [shown]);

  if (!status) return <span className={s.sign} aria-hidden="true" />;
  return (
    <button
      ref={ref}
      type="button"
      className={`${s.sign} ${status.open ? s.signOpen : s.signClosed} ${shown ? s.signShown : ""}`}
      aria-label={status.label}
      onClick={() => setShown((v) => !v)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={status.open ? "/brand/panneau-ouvert.webp" : "/brand/panneau-ferme.webp"} alt="" width={360} height={190} />
      <span className={s.signTip} aria-hidden="true">
        <i />
        {status.label}
      </span>
    </button>
  );
}

/** Pastille texte « Ouvert / Fermé » (gardée pour d'autres usages). */
export function OpenStatus() {
  const status = useOpenStatus();
  if (!status) return <span className={s.status} aria-hidden="true" />;
  return (
    <span className={`${s.status} ${status.open ? s.statusOpen : ""}`}>
      <i aria-hidden="true" />
      {status.label}
    </span>
  );
}
