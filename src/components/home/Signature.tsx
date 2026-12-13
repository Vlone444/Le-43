import Link from "next/link";
import { BurgerArt } from "@/components/neon/BurgerArt";
import { NeonCrown } from "@/components/neon/NeonIcons";
import { productsById } from "@/content/menu";
import { eur } from "@/lib/money";
import s from "./Signature.module.css";

const POINTS = [
  {
    t: "Deux steaks smashés",
    icon: <path d="M4 14h16M6 10c0-3 2.7-5 6-5s6 2 6 5M5 18h14" />,
  },
  {
    t: "Cheddar, bacon de bœuf fumé, œuf",
    icon: <path d="M12 3c3 3.5 5 6.5 5 9.5a5 5 0 0 1-10 0C7 9.5 9 6.5 12 3Z" />,
  },
  {
    t: "Oignons, pickles, sauce Le 43",
    icon: <path d="M5 12l4 4L19 6" />,
  },
];

/** Burger signature, en split plein écran (mise en page du template). */
export function Signature() {
  const p = productsById.get("le-43-authentique");
  if (!p) return null;
  return (
    <section className={s.section} aria-labelledby="signature-title">
      <div className={s.visual} data-reveal data-draw>
        <div className={s.glow} aria-hidden="true" />
        <div className={s.stack}>
          <BurgerArt className={s.burger} idPrefix="sig" />
          <NeonCrown className={s.crown} />
        </div>
      </div>

      <div className={s.copy} data-trail="right" data-trail-offset="40">
        <p className="eyebrow" data-reveal>
          La signature
        </p>
        <h2 id="signature-title" className={s.title} data-reveal>
          Le 43 <span className="script">Authentique.</span>
        </h2>
        <p className={s.lead} data-reveal>
          Celui qui porte la couronne. Deux steaks écrasés sur la plaque brûlante pour une croûte bien caramélisée, et tout ce qu&apos;il faut autour.
        </p>
        <ul className={s.points} data-reveal>
          {POINTS.map((pt) => (
            <li key={pt.t}>
              <span className={s.icon}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {pt.icon}
                </svg>
              </span>
              {pt.t}
            </li>
          ))}
        </ul>
        <div className={s.buy} data-reveal>
          <Link href={`/commander?produit=${p.id}`} className="btn btn-primary">
            Commander le 43
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <span className={s.price}>{eur(p.price)}</span>
        </div>
      </div>
    </section>
  );
}
