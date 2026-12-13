"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { openStatus } from "@/lib/hours";
import s from "./Header.module.css";

function useOpenStatus() {
  const [status, setStatus] = useState<ReturnType<typeof openStatus> | null>(null);
  useEffect(() => {
    const update = () => setStatus(openStatus());
    update();
    const t = window.setInterval(update, 60_000);
    return () => window.clearInterval(t);
  }, []);
  return status;
}

/**
 * Panneau « Open / Closed » suspendu (images fournies), choisi à l'heure de Paris.
 * Au survol : l'info en français (ex. « Fermé · ouvre demain à 19h »).
 * Rendu après montage pour éviter tout décalage d'hydratation.
 */
export function OpenSign() {
  const status = useOpenStatus();
  if (!status) return <span className={s.sign} aria-hidden="true" />;
  return (
    <Link href="/#nous-trouver" className={`${s.sign} ${status.open ? s.signOpen : s.signClosed}`} aria-label={status.label}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={status.open ? "/brand/panneau-ouvert.webp" : "/brand/panneau-ferme.webp"} alt="" width={360} height={190} />
      <span className={s.signTip} aria-hidden="true">
        <i />
        {status.label}
      </span>
    </Link>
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
