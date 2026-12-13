import Link from "next/link";
import { NeonFood } from "@/components/neon/NeonIcons";
import { categories, productsByCategory } from "@/content/menu";
import { eur } from "@/lib/money";
import s from "./MenuTeaser.module.css";

/** Les 4 univers de la carte. */
export function MenuTeaser() {
  const shown = categories.filter((c) => c.id !== "boissons");
  return (
    <section className={s.section} aria-labelledby="carte-title">
      <div className="container">
        <div className={s.head} data-trail="left" data-trail-offset="20">
          <div data-reveal>
            <p className="eyebrow">La carte</p>
            <h2 id="carte-title" className="section-title">
              Quatre façons <br />
              de <span className="neon-text-1">régner</span>
            </h2>
          </div>
          <p className={s.intro} data-reveal style={{ ["--reveal-delay" as string]: ".1s" }}>
            Tout est préparé à la commande, avec des produits halal. Choisis ton camp — ou prends un peu de tout.
          </p>
        </div>

        <div className={s.grid}>
          {shown.map((c, i) => {
            const items = productsByCategory(c.id);
            const from = items.length ? Math.min(...items.map((p) => p.price)) : null;
            return (
              <Link
                key={c.id}
                href={`/commander#${c.id}`}
                className={s.card}
                data-reveal
                data-draw
                style={{ ["--reveal-delay" as string]: `${i * 0.08}s`, ["--draw-delay" as string]: `${0.2 + i * 0.12}s` }}
              >
                <span className={s.num}>0{i + 1}</span>
                <NeonFood kind={c.illustration} tone={i % 2 ? 2 : 1} className={s.icon} />
                <div className={s.body}>
                  <h3>{c.name}</h3>
                  <p>{c.tagline}</p>
                  <div className={s.meta}>
                    <span>{items.length} choix</span>
                    {from !== null && <span>dès {eur(from)}</span>}
                  </div>
                </div>
                <span className={s.arrow} aria-hidden="true">
                  →
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
