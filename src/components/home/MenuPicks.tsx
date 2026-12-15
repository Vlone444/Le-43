import Link from "next/link";
import { HalalBadge } from "@/components/neon/HalalBadge";
import { NeonFood } from "@/components/neon/NeonIcons";
import { productHref, productsById, SIGNATURE_IDS, type Illustration, type Product } from "@/content/menu";
import { site } from "@/content/site";
import { eur } from "@/lib/money";
import s from "./MenuPicks.module.css";

/** Photos détourées utilisées tant qu'un produit n'a pas sa propre photo. */
const CUTOUTS: Partial<Record<Illustration, string>> = {
  burger: site.media.heroBurger,
  pizza: site.media.heroPizza,
  panuozzo: site.media.heroPanuozzo,
};

/** « Nos signatures » : les incontournables du 43 (deux smash, un panuozzo, une pizza). */
export function MenuPicks() {
  const picks = SIGNATURE_IDS.map((id) => productsById.get(id)).filter((p): p is Product => Boolean(p && !p.unavailable));

  return (
    <section className={s.section} aria-labelledby="carte-title">
      <div className="container">
        <div className={s.head}>
          <div data-reveal data-trail="left" data-trail-offset="10" data-trail-loop="80">
            <h2 id="carte-title" className={`section-title ${s.title}`}>
              Nos <span className="neon-text-1">signatures.</span>
            </h2>
          </div>
          <div className={s.side} data-reveal style={{ ["--reveal-delay" as string]: ".1s" }}>
            <HalalBadge className={s.halal} />
            <Link href="/commander" className={s.more}>
              Voir toute la carte
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>

        <div className={s.grid}>
          {picks.map((p, i) => {
            const photo = p.image ?? CUTOUTS[p.illustration];
            const real = Boolean(p.image) && !p.cutout;
            return (
              <article key={p.id} className={s.card} data-reveal style={{ ["--reveal-delay" as string]: `${i * 0.07}s` }}>
                <Link href={productHref(p.id)} className={s.cardLink}>
                  <h3 className={s.name}>{p.name}</h3>
                  <p className={s.sub}>{p.description}</p>
                  <span className={`${s.photo} ${real ? s.real : ""}`}>
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt={p.name} loading="lazy" decoding="async" />
                    ) : (
                      <NeonFood kind={p.illustration} tone={1} className={s.icon} />
                    )}
                  </span>
                </Link>
                <div className={s.foot}>
                  <span className={s.price}>{eur(p.price)}</span>
                  <Link href={productHref(p.id)} className={s.buy} aria-label={`Acheter ${p.name}, ${eur(p.price)}`}>
                    Acheter
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
