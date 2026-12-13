"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { BADGE_LABELS, categories, products, type CategoryId } from "@/content/menu";
import { eur } from "@/lib/money";
import s from "./MenuPicks.module.css";

type Filter = "top" | CategoryId;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "top", label: "Incontournables" },
  ...categories.filter((c) => c.id !== "boissons").map((c) => ({ id: c.id as Filter, label: c.name })),
];

/** « La carte » en bref : filtres en pastilles + 4 cartes produit (mise en page du template). */
export function MenuPicks() {
  const [filter, setFilter] = useState<Filter>("top");
  const shown = useMemo(() => {
    const available = products.filter((p) => !p.unavailable && p.category !== "boissons");
    const list = filter === "top" ? available.filter((p) => p.badges?.length) : available.filter((p) => p.category === filter);
    return list.slice(0, 4);
  }, [filter]);

  return (
    <section className={s.section} aria-labelledby="carte-title">
      <div className="container">
        <div className={s.head}>
          <div data-reveal data-trail="left" data-trail-offset="10">
            <p className="eyebrow">La carte</p>
            <h2 id="carte-title" className="section-title">
              Choisis <br />
              ton <span className="neon-text-1">camp.</span>
            </h2>
          </div>
          <div className={s.side} data-reveal style={{ ["--reveal-delay" as string]: ".1s" }}>
            <p>Une carte courte, préparée à la commande. Smash burgers, panuozzo, pizzas et desserts, tout est halal.</p>
            <Link href="/commander" className={s.more}>
              Voir toute la carte
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>

        <div className={s.filters} role="tablist" aria-label="Filtrer la carte">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={`${s.filter} ${filter === f.id ? s.filterOn : ""}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className={s.grid} role="tabpanel">
          {shown.map((p, i) => (
            <article key={`${filter}-${p.id}`} className={s.card} style={{ ["--i" as string]: i }}>
              <Link href={`/commander?produit=${p.id}`} className={s.cardLink} aria-label={`${p.name}, ${eur(p.price)}`}>
                <ProductVisual image={p.image} illustration={p.illustration} alt={p.name} tone={i % 2 ? 2 : 1} className={s.visual} sizes="(max-width: 700px) 100vw, 300px" />
              </Link>
              <div className={s.body}>
                <div className={s.meta}>
                  {p.badges?.[0] ? <span className={s.badge}>{BADGE_LABELS[p.badges[0]]}</span> : <span className={s.cat}>{categories.find((c) => c.id === p.category)?.name}</span>}
                  <span className={s.halal}>Halal</span>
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
