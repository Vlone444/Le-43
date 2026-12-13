import { site } from "@/content/site";
import s from "./Promises.module.css";

const ITEMS = [
  { k: "100%", t: "Halal", d: "Viandes et produits halal, du steak au bacon de bœuf. Venez en famille l'esprit tranquille." },
  { k: "Maison", t: "Pâte à pizza", d: "La pâte de nos pizzas et panuozzo est préparée et cuite sur place, chaque jour." },
  { k: `~${site.ordering.prepMinutes}'`, t: "Prêt à récupérer", d: "Commande et paie en ligne, choisis ton heure, passe récupérer. Zéro attente." },
];

export function Promises() {
  return (
    <section className={s.section} aria-label="Nos engagements">
      <div className={`container ${s.grid}`} data-trail="left" data-trail-offset="-30">
        {ITEMS.map((it, i) => (
          <div key={it.t} className={s.item} data-reveal style={{ ["--reveal-delay" as string]: `${i * 0.1}s` }}>
            <span className={`${s.k} ${i === 1 ? "neon-text-2" : "neon-text-1"}`}>{it.k}</span>
            <h3>{it.t}</h3>
            <p>{it.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
