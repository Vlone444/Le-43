import { CrownPath } from "@/components/neon/NeonIcons";
import s from "./BrandBand.module.css";

const WORDS = ["Smash burgers", "Panuozzo", "Pizzas", "Desserts", "100 % halal", "Pâte maison"];

function Crown() {
  return (
    <svg className={s.crown} viewBox="586 214 510 400" fill="none" stroke="currentColor" strokeWidth="30" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <CrownPath />
    </svg>
  );
}

/** Damier + bandeau défilant (mise en page du template), aux couleurs de la DA. */
export function BrandBand() {
  const row = WORDS.map((w) => (
    <span key={w} className={s.item}>
      {w}
      <Crown />
    </span>
  ));
  return (
    <div className={s.wrap} aria-hidden="true">
      <div className={s.checker} />
      <div className={s.band}>
        <div className={s.track}>
          {row}
          {row}
        </div>
      </div>
      <div className={`${s.checker} ${s.checkerBottom}`} />
    </div>
  );
}
