import Link from "next/link";
import { HalalBadge } from "@/components/neon/HalalBadge";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { BADGE_LABELS, categories, productsById, SIGNATURE_IDS, type Product } from "@/content/menu";
import { eur } from "@/lib/money";
import s from "./MenuPicks.module.css";

const CATEGORY_LABEL: Record<string, string> = {
  "smash-burgers": "Smash burger",
  panuozzo: "Panuozzo",
  pizzas: "Pizza",
  desserts: "Dessert",
};

/** « Nos signatures » : les incontournables du 43 (deux smash, un panuozzo, une pizza). */
export function MenuPicks() {
  const picks = SIGNATURE_IDS.map((id) => productsById.get(id)).filter((p): p is Product => Boolean(p && !p.unavailable));

  return (
    <section className={s.section} aria-labelledby="carte-title">
      <div className="container">
        <div className={s.head}>
          <div data-reveal data-trail="left" data-trail-offset="10" data-trail-loop="80">
            <HalalBadge className={s.halal} />
            <h2 id="carte-title" className={`section-title ${s.title}`}>
              Nos <span className="neon-text-1">signatures.</span>
            </h2>
          </div>
          <div className={s.side} data-reveal style={{ ["--reveal-delay" as string]: ".1s" }}>
            <p>Ce qu&apos;on vous conseille en premier. Préparé à la commande, 100&nbsp;% halal.</p>
            <Link href="/commander" className={s.more}>
              Voir toute la carte
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>

        <div className={s.grid}>
          {picks.map((p, i) => (
            <article key={p.id} className={s.card} data-reveal style={{ ["--reveal-delay" as string]: `${i * 0.07}s` }}>
              <Link href={`/commander?produit=${p.id}`} className={s.cardLink} aria-label={`${p.name}, ${eur(p.price)}`}>
                <ProductVisual image={p.image} illustration={p.illustration} alt={p.name} tone={i % 2 ? 2 : 1} className={s.visual} sizes="(max-width: 700px) 50vw, 300px" />
              </Link>
              <div className={s.body}>
                <div className={s.meta}>
                  <span className={s.cat}>{CATEGORY_LABEL[p.category] ?? categories.find((c) => c.id === p.category)?.name}</span>
                  {p.badges?.[0] && <span className={s.badge}>{BADGE_LABELS[p.badges[0]]}</span>}
                </div>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <div className={s.foot}>
                  <span className={s.price}>{eur(p.price)}</span>
                  <Link href={`/commander?produit=${p.id}`} className={s.add} aria-label={`Ajouter ${p.name}`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
