import type { Metadata } from "next";
import { Suspense } from "react";
import { NeonTrail } from "@/components/neon/NeonTrail";
import { MenuBrowser } from "@/components/order/MenuBrowser";
import { site } from "@/content/site";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "La carte — commander en ligne",
  description: "Smash burgers, panuozzo, pizzas et desserts halal. Commandez en ligne et récupérez au 43 à Jarville-la-Malgrange.",
};

export default function OrderPage() {
  return (
    <div className={s.page}>
      <NeonTrail headRatio={0.7} />
      <header className={`container ${s.head}`} data-trail="right" data-trail-offset="60">
        <p className="eyebrow">Click &amp; collect</p>
        <h1 className={s.title}>
          La <span className="script neon-text-1">carte</span>
        </h1>
        <p className={s.lead}>Compose ta commande, paie en ligne en toute sécurité avec SumUp et récupère-la au comptoir.</p>
        <ul className={s.infos}>
          <li className="chip chip-neon-2">À emporter</li>
          <li className="chip">Prêt en ~{site.ordering.prepMinutes} min</li>
          <li className="chip">{site.address.street}</li>
          <li className="chip">100 % halal</li>
        </ul>
        <p className={s.delivery}>
          Envie d&apos;être livré ? Retrouve-nous sur{" "}
          <a href={site.delivery.uberEats} target="_blank" rel="noopener noreferrer">
            Uber Eats
          </a>{" "}
          et{" "}
          <a href={site.delivery.deliveroo} target="_blank" rel="noopener noreferrer">
            Deliveroo
          </a>
          .
        </p>
      </header>
      <Suspense>
        <MenuBrowser />
      </Suspense>
      <div data-trail="center" aria-hidden="true" style={{ height: 80 }} />
    </div>
  );
}
