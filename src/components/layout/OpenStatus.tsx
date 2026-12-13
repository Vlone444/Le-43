"use client";

import { useEffect, useState } from "react";
import { openStatus } from "@/lib/hours";
import s from "./Header.module.css";

/** Pastille « Ouvert / Fermé » calculée à l'heure de Paris (rendu après montage, sans décalage d'hydratation). */
export function OpenStatus() {
  const [status, setStatus] = useState<ReturnType<typeof openStatus> | null>(null);
  useEffect(() => {
    const update = () => setStatus(openStatus());
    update();
    const t = window.setInterval(update, 60_000);
    return () => window.clearInterval(t);
  }, []);
  if (!status) return <span className={s.status} aria-hidden="true" />;
  return (
    <span className={`${s.status} ${status.open ? s.statusOpen : ""}`}>
      <i aria-hidden="true" />
      {status.label}
    </span>
  );
}
