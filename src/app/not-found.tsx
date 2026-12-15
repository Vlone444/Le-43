import type { Metadata } from "next";
import Link from "next/link";
import SiteLayout from "./(site)/layout";
import s from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Page introuvable",
};

/** 404 aux couleurs du 43 (avec l'en-tête et le pied de page du site). */
export default function NotFound() {
  return (
    <SiteLayout>
      <section className={`container ${s.page}`} aria-labelledby="nf-title">
        <p className={s.code} aria-hidden="true">
          404
        </p>
        <h1 id="nf-title" className={s.title}>
          Page <span className="script neon-text-1">introuvable</span>
        </h1>
        <p className={s.lead}>Cette page n&apos;existe pas ou plus. Les burgers, eux, sont toujours là.</p>
        <div className={s.actions}>
          <Link href="/commander" className="btn btn-primary">
            Voir la carte
          </Link>
          <Link href="/" className="btn btn-ghost">
            Retour à l&apos;accueil
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
