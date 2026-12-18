"use client";

import { usePathname } from "next/navigation";
import { site } from "@/content/site";
import s from "./PhoneBubble.module.css";

/** « 09 56 11 04 21 » → « +33956110421 » (format international, pour que l'appel marche aussi à l'étranger). */
function dialNumber(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits.startsWith("+") ? digits : `+33${digits.replace(/^0/, "")}`;
}

/**
 * Bulle « Appeler » toujours visible en bas à droite : un appui lance l'appel (tel:).
 * Sur la carte elle se place au-dessus de la bannière « Voir le panier ».
 */
export function PhoneBubble() {
  const pathname = usePathname();
  if (!site.phone) return null;
  const ordering = pathname === "/commander"; // la bannière du panier n'existe que sur la carte
  return (
    <a
      href={`tel:${dialNumber(site.phone)}`}
      className={`${s.bubble} ${ordering ? s.raised : ""}`}
      aria-label={`Appeler le restaurant au ${site.phone}`}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
      </svg>
      <span className={s.number}>{site.phone}</span>
    </a>
  );
}
