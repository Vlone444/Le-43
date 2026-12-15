"use client";

import { useEffect, useState } from "react";
import s from "./FindUs.module.css";

const KEY = "le43-maps-ok";

/**
 * Google Maps peut déposer des cookies : la carte n'est chargée qu'après un clic
 * (choix mémorisé sur cet appareil). En attendant, lien direct vers Google Maps.
 */
export function MapConsent({
  src,
  title,
  href,
  address,
  buttonClassName = "btn btn-primary btn-sm",
}: {
  src: string;
  title: string;
  href: string;
  address: string;
  buttonClassName?: string;
}) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "1") setOk(true);
    } catch {}
  }, []);

  if (ok) return <iframe title={title} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />;

  return (
    <div className={s.mapGate}>
      <svg className={s.mapPin} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21Z" />
        <circle cx="12" cy="9.5" r="2.6" />
      </svg>
      <p className={s.mapAddr}>{address}</p>
      <button
        type="button"
        className={buttonClassName}
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
          setOk(true);
        }}
      >
        Afficher la carte
      </button>
      <a className={s.mapLink} href={href} target="_blank" rel="noopener noreferrer">
        Ouvrir dans Google Maps →
      </a>
      <p className={s.mapNote}>La carte est fournie par Google, qui peut déposer des cookies. Elle ne se charge que si tu cliques sur « Afficher la carte ».</p>
    </div>
  );
}
