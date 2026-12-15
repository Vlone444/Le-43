import type { Metadata } from "next";
import Link from "next/link";
import { fullAddress, hoursForDisplay, mapsDirectionsUrl, site, wazeUrl } from "@/content/site";
import s from "./contact.module.css";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contacter ${site.name} : adresse, horaires, commande en ligne et livraison à Jarville-la-Malgrange.`,
};

export default function ContactPage() {
  const hours = hoursForDisplay();
  const socials = Object.entries(site.socials).filter(([, url]) => url);
  return (
    <section className={`container ${s.page}`} aria-labelledby="contact-title">
      <h1 id="contact-title" className={s.title}>
        On t&apos;<span className="neon-text-1">attend.</span>
      </h1>
      <p className={s.lead}>Une question, une grosse commande, un anniversaire ? Passe nous voir au restaurant, on s’occupe du reste.</p>

      <div className={s.grid}>
        <div className={s.card} data-reveal>
          <h2>Adresse</h2>
          <p className={s.big}>
            {site.address.street}
            <br />
            {site.address.zip} {site.address.city}
          </p>
          <div className={s.actions}>
            <a className="btn btn-primary btn-sm" href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Itinéraire Google Maps vers ${fullAddress}`}>
              Google Maps
            </a>
            <a className="btn btn-ghost btn-sm" href={wazeUrl} target="_blank" rel="noopener noreferrer">
              Waze
            </a>
          </div>
        </div>

        <div className={s.card} data-reveal style={{ ["--reveal-delay" as string]: ".06s" }}>
          <h2>Commander</h2>
          <p>À emporter, payé en ligne et prêt au comptoir, ou en livraison.</p>
          <div className={s.actions}>
            <Link className="btn btn-primary btn-sm" href="/commander">
              Se régaler
            </Link>
            <a className="btn btn-ghost btn-sm" href={site.delivery.uberEats} target="_blank" rel="noopener noreferrer">
              Uber Eats
            </a>
            <a className="btn btn-ghost btn-sm" href={site.delivery.deliveroo} target="_blank" rel="noopener noreferrer">
              Deliveroo
            </a>
          </div>
        </div>

        {(site.phone || site.email || socials.length > 0) && (
          <div className={s.card} data-reveal style={{ ["--reveal-delay" as string]: ".12s" }}>
            <h2>Nous joindre</h2>
            {site.phone && (
              <p className={s.big}>
                <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>
              </p>
            )}
            {site.email && (
              <p>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </p>
            )}
            {socials.length > 0 && (
              <ul className={s.socials}>
                {socials.map(([name, url]) => (
                  <li key={name}>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className={s.card} data-reveal style={{ ["--reveal-delay" as string]: ".18s" }}>
          <h2>Horaires</h2>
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
    </section>
  );
}
