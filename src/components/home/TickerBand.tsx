import s from "./TickerBand.module.css";

const WORDS = ["Smash burgers", "Panuozzo", "Pizzas", "Desserts", "100 % halal", "Pâte maison"];

/** Deux bandeaux néon qui défilent et se croisent. */
export function TickerBand() {
  const row = (
    <>
      {WORDS.map((w) => (
        <span key={w} className={s.item}>
          {w} <i aria-hidden="true">✦</i>
        </span>
      ))}
    </>
  );
  return (
    <div className={s.wrap} aria-hidden="true">
      <div className={`${s.band} ${s.b1}`}>
        <div className={s.track}>
          {row}
          {row}
        </div>
      </div>
      <div className={`${s.band} ${s.b2}`}>
        <div className={`${s.track} ${s.reverse}`}>
          {row}
          {row}
        </div>
      </div>
    </div>
  );
}
