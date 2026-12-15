import type { Metadata } from "next";
import Link from "next/link";
import { MapConsent } from "@/components/home/MapConsent";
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
    a: "Écris-le dans « Une précision pour la cuisine ? » au moment de commander. La liste des allergènes est disponible sur demande au restaurant.",
  },
  {
    q: "Vous livrez ?",
    a: "Oui, via Uber Eats et Deliveroo. Les prix et les frais de livraison sont fixés par ces plateformes et peuvent être un peu plus élevés qu'au comptoir.",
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
        <nav className={s.jump} aria-label="Sur cette page">
          <a href="#commander">Commander</a>
          <a href="#livraison">Livraison</a>
          <a href="#venir">Adresse &amp; parking</a>
          <a href="#faq">Questions fréquentes</a>
        </nav>
      </header>

      {/* ── Commander ─────────────────────────────────────────── */}
      <section id="commander" className={s.section} aria-labelledby="t-commander">
        <h2 id="t-commander" className={s.h2}>
          Commander en ligne
        </h2>
        <ol className={s.steps}>
          <li>
            <strong>Tu choisis</strong>
            <span>Compose ta commande sur la carte (menus, sauces, suppléments).</span>
          </li>
          <li>
            <strong>Tu paies en ligne</strong>
            <span>Par carte bancaire, paiement sécurisé SumUp.</span>
          </li>
          <li>
            <strong>On prépare</strong>
            <span>Prêt en ~{site.ordering.prepMinutes} min, ou à l&apos;heure que tu as choisie.</span>
          </li>
          <li>
            <strong>Tu récupères</strong>
            <span>Au comptoir : donne simplement ton nom.</span>
          </li>
        </ol>

        <div className={s.rules}>
          <h3>Les conditions en bref</h3>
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
            <Link href="/commander" className="btn btn-primary">
              Voir la carte
            </Link>
            <Link href="/cgv" className="btn btn-ghost">
              Conditions générales de vente
            </Link>
          </div>
        </div>
      </section>

      {/* ── Livraison ─────────────────────────────────────────── */}
      <section id="livraison" className={s.section} aria-labelledby="t-livraison">
        <h2 id="t-livraison" className={s.h2}>
          Livraison
        </h2>
        <div className={s.grid}>
          <div className={s.card}>
            <h3>Uber Eats &amp; Deliveroo</h3>
            <p>On livre via les plateformes. Prix et frais de livraison fixés par elles, parfois un peu plus élevés qu&apos;au comptoir.</p>
            <div className={s.actions}>
              <a className="btn btn-ghost btn-sm" href={site.delivery.uberEats} target="_blank" rel="noopener noreferrer">
                Uber Eats
              </a>
              <a className="btn btn-ghost btn-sm" href={site.delivery.deliveroo} target="_blank" rel="noopener noreferrer">
                Deliveroo
              </a>
            </div>
          </div>
          {site.phone && (
            <div className={s.card}>
              <h3>Par téléphone</h3>
              <p>Une question sur la livraison, une commande de groupe ou un souci avec ta commande ? Appelle-nous pendant les horaires d&apos;ouverture.</p>
              <p className={s.big}>
                <a href={tel}>{site.phone}</a>
              </p>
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
                <a className="btn btn-primary btn-sm" href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer">
                  Google Maps
                </a>
                <a className="btn btn-ghost btn-sm" href={wazeUrl} target="_blank" rel="noopener noreferrer">
                  Waze
                </a>
              </div>
            </div>
            <div className={s.card}>
              <h3>{site.parking.title}</h3>
              <p>{site.parking.details}</p>
              <p className={s.small}>{site.parking.address}</p>
              <div className={s.actions}>
                <a className="btn btn-ghost btn-sm" href={parkingDirectionsUrl} target="_blank" rel="noopener noreferrer">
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
            <MapConsent src={mapsEmbedUrl} title={`Carte : Le 43, ${fullAddress}`} href={mapsDirectionsUrl} address={fullAddress} />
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
    </div>
  );
}
