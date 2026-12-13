import Image from "next/image";
import Link from "next/link";
import { NeonFood } from "@/components/neon/NeonIcons";
import { site } from "@/content/site";
import s from "./FinalCta.module.css";

/** Appel final « Une petite faim ? » (mise en page du template) avec le logo rond officiel. */
export function FinalCta() {
  return (
    <section className={s.section} aria-labelledby="cta-title">
      <div className={`container ${s.grid}`}>
        <div className={s.copy} data-trail="left" data-trail-offset="-20">
          <p className={`script ${s.kicker}`} data-reveal>
            Le 43, c&apos;est royal.
          </p>
          <h2 id="cta-title" className={s.title} data-reveal>
            Une petite <br />
            faim&nbsp;?
          </h2>
          <p className={s.lead} data-reveal>
            Commande à emporter sur le site, paie en ligne et récupère au comptoir. Ou fais-toi livrer avec Uber Eats et Deliveroo.
          </p>
          <div className={s.ctas} data-reveal>
            <Link href="/commander" className="btn btn-primary">
              Commander à emporter
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
              </svg>
            </Link>
            <a href={site.delivery.uberEats} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
              Livraison
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="6" cy="17" r="3" />
                <circle cx="18" cy="17" r="3" />
                <path d="M6 17h4l3-7h4l1 7M13 10l-2-4H8" />
              </svg>
            </a>
          </div>
        </div>

        <div className={s.visual} data-reveal data-draw>
          {site.media.ctaPhoto ? (
            <Image src={site.media.ctaPhoto} alt="Burgers et frites du 43" fill sizes="(max-width: 900px) 100vw, 600px" className={s.photo} />
          ) : (
            <>
              <div className={s.halo} aria-hidden="true" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={site.media.badge} alt="Logo Le 43 : smash burger, pizza, sandwich, authentique" width={720} height={738} className={s.badge} loading="lazy" />
              <NeonFood kind="fries" tone={2} className={`${s.float} ${s.f1}`} />
              <NeonFood kind="drink" tone={1} className={`${s.float} ${s.f2}`} />
              <NeonFood kind="dessert" tone={2} className={`${s.float} ${s.f3}`} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
