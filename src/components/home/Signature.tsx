import Link from "next/link";
import { BurgerArt } from "@/components/neon/BurgerArt";
import { NeonCrown } from "@/components/neon/NeonIcons";
import { productsById } from "@/content/menu";
import { eur } from "@/lib/money";
import s from "./Signature.module.css";

const INGREDIENTS = ["2 steaks smashés", "Cheddar fondu", "Bacon de bœuf fumé", "Œuf", "Oignons", "Pickles", "Sauce Le 43"];

/** Mise en avant du burger signature. */
export function Signature() {
  const p = productsById.get("le-43-authentique");
  if (!p) return null;
  return (
    <section className={s.section} aria-labelledby="signature-title">
      <div className={`container ${s.grid}`}>
        <div className={s.visual} data-reveal data-draw data-trail="right" data-trail-offset="120">
          <div className={s.ring} aria-hidden="true" />
          <BurgerArt className={s.burger} idPrefix="sig" />
          <NeonCrown className={s.crown} tone={2} />
        </div>
        <div className={s.copy}>
          <p className="eyebrow" data-reveal>
            La signature
          </p>
          <h2 id="signature-title" className={s.title} data-reveal>
            Le 43 <span className="script neon-text-2">Authentique</span>
          </h2>
          <p className={s.lead} data-reveal>
            Celui qui porte la couronne. Deux steaks écrasés sur la plaque brûlante pour une croûte bien caramélisée, et tout ce qu&apos;il faut autour.
          </p>
          <ul className={s.tags} data-reveal>
            {INGREDIENTS.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
          <div className={s.buy} data-reveal>
            <span className={s.price}>{eur(p.price)}</span>
            <Link href={`/commander?produit=${p.id}`} className="btn btn-primary">
              Je le veux
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
