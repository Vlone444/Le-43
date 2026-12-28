import type { Metadata } from "next";
import { DeliverooLogo, UberEatsLogo } from "@/components/neon/DeliveryLogos";
import { NeonTrail } from "@/components/neon/NeonTrail";
import { Suspense } from "react";
import { Featured, MenuBrowser } from "@/components/order/MenuBrowser";
import { ShopNotice } from "@/components/shop/ShopNotice";
import { site } from "@/content/site";
import s from "./page.module.css";

export const metadata: Metadata = {
  title: "La carte — commander en ligne",
  description: "Smash burgers, panuozzo, pizzas, salades, desserts et boissons, 100 % halal. Commandez en ligne et récupérez au 43 à Jarville-la-Malgrange.",
};

export default function OrderPage() {
  return (
    <div className={s.page}>
      <NeonTrail headRatio={0.7} />
      <header className={`container ${s.head}`} data-trail="right" data-trail-offset="60">
        <h1 className={s.title}>La carte</h1>
        <div className={s.delivery}>
          <p>Envie d&apos;être livré&nbsp;? Retrouve-nous sur Uber&nbsp;Eats et Deliveroo.</p>
          <div className={s.apps}>
            <a
              className={`${s.app} ${s.uber}`}
              href={site.delivery.uberEats}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Commander Le 43 sur Uber Eats (nouvel onglet)"
            >
              <span className={s.logo}>
                <UberEatsLogo />
              </span>
              Uber Eats
            </a>
            <a
              className={`${s.app} ${s.roo}`}
              href={site.delivery.deliveroo}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Commander Le 43 sur Deliveroo (nouvel onglet)"
            >
              <span className={s.logo}>
                <DeliverooLogo />
              </span>
              Deliveroo
            </a>
          </div>
        </div>
        <ShopNotice className={s.shopNotice} />
      </header>
      <Featured />
      <Suspense>
        <MenuBrowser />
      </Suspense>
      <div data-trail="center" aria-hidden="true" style={{ height: 80 }} />
    </div>
  );
}
