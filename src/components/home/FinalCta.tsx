import Link from "next/link";
import { NeonCrown } from "@/components/neon/NeonIcons";
import { site } from "@/content/site";
import s from "./FinalCta.module.css";

export function FinalCta() {
  return (
    <section className={s.section} aria-labelledby="cta-title">
      <div className={`container ${s.box}`} data-reveal data-draw data-trail="center" data-trail-offset="-10">
        <NeonCrown className={s.crown} tone={2} />
        <h2 id="cta-title" className={s.title}>
          Faim&nbsp;? <br />
          <span className="script neon-text-1">Le trône t&apos;attend.</span>
        </h2>
        <p className={s.lead}>Commande en 2 minutes, paie en ligne en toute sécurité, récupère au comptoir.</p>
        <div className={s.ctas}>
          <Link href="/commander" className="btn btn-primary">
            Commander à emporter
          </Link>
          <a href={site.delivery.uberEats} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
            Livraison Uber Eats
          </a>
        </div>
      </div>
    </section>
  );
}
