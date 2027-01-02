import type { Metadata } from "next";
import Link from "next/link";
import { MapConsent } from "@/components/home/MapConsent";
import { ShopNotice } from "@/components/shop/ShopNotice";
import { DeliverooLogo, GoogleMapsLogo, UberEatsLogo, WazeLogo } from "@/components/neon/DeliveryLogos";
import fu from "@/components/home/FindUs.module.css";
import { fullAddress, hoursForDisplay, mapsDirectionsUrl, mapsEmbedUrl, parkingDirectionsUrl, site, wazeUrl } from "@/content/site";
import s from "./infos.module.css";

export const metadata: Metadata = {
  title: "Infos pratiques",
  description: `Commander au ${site.name} : retrait au comptoir, paiement en ligne, livraison, adresse, parking, horaires et questions fréquentes.`,
};

const tel = site.phone ? `tel:${site.phone.replace(/\s/g, "")}` : "";

/** Questions fréquentes : texte simple (réutilisé pour les données structurées Google). */
const FAQ: { q: string; a: string }[] = [
  { q: "Tout est halal ?", a: "Oui, tout est 100 % halal. La viande est fraîche et vient de notre boucherie partenaire." },
  {
    q: "C'est fait maison ?",
    a: "Oui : la pâte des pizzas et des panuozzo est faite maison, comme les frites. La viande est fraîche, de boucherie.",
  },
  { q: "On peut manger sur place ?", a: "Oui, sur place ou à emporter. Tu peux aussi commander en ligne et passer récupérer ta commande au comptoir." },
  {
    q: "Comment commander en ligne ?",
    a: "Choisis tes produits sur la carte, ajoute-les au panier, indique ton nom et ton téléphone, choisis l'heure de retrait et paie par carte. Ta commande arrive directement en cuisine.",
  },
  {
    q: "Combien de temps pour préparer ma commande ?",
    a: `Environ ${site.ordering.prepMinutes} minutes. Aux heures de pointe (vendredi et samedi soir), ça peut prendre un peu plus.`,
  },
  {
    q: "Je peux commander à l'avance ?",
    a: "Oui. Choisis « Choisir une heure » au moment de payer : les créneaux de 15 minutes suivent nos horaires d'ouverture. Même quand c'est fermé, tu peux commander pour la prochaine ouverture.",
  },
  {
    q: "Comment je paie ?",
    a: "En ligne, par carte bancaire, via SumUp (paiement sécurisé). Tes données bancaires ne passent jamais par notre site.",
  },
  {
    q: "Je suis en retard pour récupérer ma commande, c'est grave ?",
    a: `Ta commande t'attend. Au-delà de ${site.legal.pickupGraceMinutes} minutes après l'heure prévue, on ne peut plus garantir qu'elle soit aussi bonne qu'à la sortie du four.`,
  },
  {
    q: "Je peux modifier ou annuler ma commande ?",
    a: `Contacte le restaurant le plus vite possible${site.phone ? ` au ${site.phone}` : ""}. Une fois la préparation lancée, la commande ne peut plus être annulée : ce sont des produits frais, sans droit de rétractation.`,
  },
  {
    q: "Allergies, sans oignons, sauce à part… ?",
    a: `Chaque plat a une section « Non merci, sans… » pour enlever un ingrédient. Les allergènes se signalent juste avant de payer, et le reste s'écrit dans « Une précision pour la cuisine ? ». Allergie grave : appelle-nous avant de commander${site.phone ? ` au ${site.phone}` : ""}. La liste des allergènes est disponible sur demande au restaurant.`,
  },
  {
    q: "Vous livrez ?",
    a: "Oui, via Uber Eats et Deliveroo. Les prix et les frais de livraison sont fixés par ces plateformes.",
  },
  { q: "Où se garer ?", a: `${site.parking.details} Adresse du parking : ${site.parking.address}.` },
];

export default function InfosPage() {
  const hours = hoursForDisplay();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };

  return (
    <div className={`container ${s.page}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className={s.head}>
        <h1 className={s.title}>
          Infos <span className="neon-text-1">pratiques</span>
        </h1>
        <p className={s.lead}>Commander, se faire livrer, venir nous voir : tout ce qu&apos;il faut savoir avant de passer au 43.</p>
        <ShopNotice className={s.shopNotice} />
        <nav className={s.jump} aria-label="Sur cette page">
          <a href="#livraison">Livraison</a>
          <a href="#faq">Questions fréquentes</a>
          <a href="#venir">Adresse &amp; parking</a>
          <a href="#conditions">Conditions</a>
        </nav>
      </header>

      {/* ── Livraison ─────────────────────────────────────────── */}
      <section id="livraison" className={s.section} aria-labelledby="t-livraison">
        <h2 id="t-livraison" className={s.h2}>
          Livraison
        </h2>
        <div className={s.grid}>
          <div className={s.card}>
            <h3>Uber Eats &amp; Deliveroo</h3>
            <p>On livre via les plateformes. Prix et frais de livraison fixés par elles.</p>
            <div className={s.actions}>
              <a className={s.link} href={site.delivery.uberEats} target="_blank" rel="noopener noreferrer">
                <UberEatsLogo className={s.icon} />
                Uber Eats
              </a>
              <a className={s.link} href={site.delivery.deliveroo} target="_blank" rel="noopener noreferrer">
                <DeliverooLogo className={s.icon} />
                Deliveroo
              </a>
            </div>
          </div>
          {site.phone && (
            <div className={s.card}>
              <h3>Par téléphone</h3>
              <p>Une question sur la livraison, une commande de groupe ou un souci avec ta commande ? Appelle-nous pendant les horaires d&apos;ouverture.</p>
              <div className={s.actions}>
                <a className={s.link} href={tel}>
                  <svg className={s.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6.6 3.5h2.6l1.4 4.2-2 1.4a11 11 0 0 0 6.3 6.3l1.4-2 4.2 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" />
                  </svg>
                  {site.phone}
                </a>
              </div>
            </div>
          )}
          <div className={s.card}>
            <h3>Un souci avec une livraison ?</h3>
            <p>
              Pour une commande passée sur Uber Eats ou Deliveroo, signale-le d&apos;abord dans l&apos;application : c&apos;est elle qui gère le
              livreur et les remboursements.
            </p>
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────── */}
      <section id="faq" className={s.section} aria-labelledby="t-faq">
        <h2 id="t-faq" className={s.h2}>
          Questions fréquentes
        </h2>
        <div className={s.faq}>
          {FAQ.map(({ q, a }) => (
            <details key={q} className={s.qa}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <p className={s.more}>
          Une autre question ? <Link href="/contact">Contacte-nous</Link> ou passe nous voir, on t&apos;attend.
        </p>
      </section>
      {/* ── Adresse & parking ─────────────────────────────────── */}
      <section id="venir" className={s.section} aria-labelledby="t-venir">
        <h2 id="t-venir" className={s.h2}>
          Adresse &amp; parking
        </h2>
        <div className={s.venue}>
          <div className={s.grid}>
            <div className={s.card}>
              <h3>Le 43</h3>
              <p className={s.big}>
                {site.address.street}
                <br />
                {site.address.zip} {site.address.city}
              </p>
              <div className={s.actions}>
                <a className={s.link} href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer">
                  <GoogleMapsLogo className={s.icon} />
                  Google Maps
                </a>
                <a className={s.link} href={wazeUrl} target="_blank" rel="noopener noreferrer">
                  <WazeLogo className={s.icon} />
                  Waze
                </a>
              </div>
            </div>
            <div className={s.card}>
              <h3>{site.parking.title}</h3>
              <p>{site.parking.details}</p>
              <p className={s.small}>{site.parking.address}</p>
              <div className={s.actions}>
                <a className={s.link} href={parkingDirectionsUrl} target="_blank" rel="noopener noreferrer">
                  <GoogleMapsLogo className={s.icon} />
                  Itinéraire vers le parking
                </a>
              </div>
            </div>
            <div className={s.card}>
              <h3>Horaires</h3>
              <ul className={s.hours}>
                {hours.map((h) => (
                  <li key={h.day}>
                    <span>{h.day}</span>
                    <span>{h.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className={`${fu.map} ${s.map}`}>
            <MapConsent buttonClassName={`${s.link} ${s.linkSolid}`} src={mapsEmbedUrl} title={`Carte : Le 43, ${fullAddress}`} href={mapsDirectionsUrl} address={fullAddress} />
          </div>
        </div>
      </section>

      {/* ── Conditions ────────────────────────────────────────── */}
      <section id="conditions" className={s.section} aria-labelledby="t-conditions">
        <h2 id="t-conditions" className={s.h2}>
          Les conditions en bref
        </h2>
        <div className={s.rules}>
          <ul>
            <li>
              Commandes <strong>pendant nos horaires</strong> : « Dès que possible » quand on est ouverts, sinon tu choisis un créneau pour la
              prochaine ouverture.
            </li>
            <li>
              <strong>Retrait au comptoir</strong> uniquement pour les commandes passées sur le site (pas de livraison depuis le site).
            </li>
            <li>
              Prix <strong>TTC en euros</strong>, payés en ligne à la commande.
            </li>
            <li>
              Passé <strong>{site.legal.pickupGraceMinutes} minutes</strong> après l&apos;heure prévue, la qualité n&apos;est plus garantie.
            </li>
            <li>
              Produits frais préparés à la demande : <strong>pas de droit de rétractation</strong>. Un souci ? Contacte-nous vite.
            </li>
          </ul>
          <div className={s.actions}>
            <Link href="/commander" className={`${s.link} ${s.linkSolid}`}>
              Voir la carte
            </Link>
            <Link href="/cgv" className={s.link}>
              Conditions générales de vente
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
