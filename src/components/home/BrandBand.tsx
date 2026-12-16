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

/** Bandeau défilant entre deux damiers, aux couleurs du hero : noir, crème, contours et néon. */
export function BrandBand() {
  const row = WORDS.map((w, i) => (
    <span key={w} className={s.item}>
      <span className={i % 2 ? s.outline : undefined}>{w}</span>
      <Crown />
    </span>
  ));
  return (
    <div className={s.wrap} aria-hidden="true" data-anim-zone>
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
