import Link from "next/link";
import { categories } from "@/content/menu";
import { fullAddress, hoursForDisplay, mapsDirectionsUrl, site } from "@/content/site";
import { BackToTop } from "./BackToTop";
import s from "./Footer.module.css";

const SOCIAL_ICONS: Record<string, React.ReactNode> = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </>
  ),
  tiktok: <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.4 5 4.6" />,
  snapchat: (
    <path d="M12 3.5c-3 0-5 2.2-5 5.2v2.1l-1.6.6c-.5.2-.4.9.1 1l1.4.4c-.6 1.6-1.7 2.8-3.4 3.4.3.8 1.4 1 2.4 1.2l.3 1.2 1.6-.2c.9 0 1.7.9 4.2.9s3.3-.9 4.2-.9l1.6.2.3-1.2c1-.2 2.1-.4 2.4-1.2-1.7-.6-2.8-1.8-3.4-3.4l1.4-.4c.5-.1.6-.8.1-1l-1.6-.6V8.7c0-3-2-5.2-5-5.2Z" />
  ),
};

/** Pied de page : dégradé bleu profond → flammes (DA officielle), plan du site, grand logo. */
export function Footer() {
  const hours = hoursForDisplay();
  const socials = Object.entries(site.socials).filter(([, url]) => url);
  return (
    <footer className={s.footer}>
      <div className={`container ${s.top}`}>
        <div className={s.intro}>
          <h2 className={s.title}>
            Viens chercher <br />
            ta <span className="script">couronne.</span>
          </h2>
          <p className={s.p}>
            Smash burgers, panuozzo et pizzas <strong>100&nbsp;% halal</strong> à Jarville-la-Malgrange. Commande en ligne, récupère au comptoir.
          </p>
          <div className={s.ctas}>
            <Link href="/commander" className="btn btn-primary btn-sm">
              Commander
            </Link>
            <a href={mapsDirectionsUrl} className="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer">
              Itinéraire
            </a>
          </div>
        </div>

        <nav className={s.cols} aria-label="Plan du site">
          <div>
            <h3 className={s.h}>Manger</h3>
            <ul className={s.links}>
              <li>
                <Link href="/commander">Toute la carte</Link>
              </li>
              {categories
                .filter((c) => c.id !== "boissons")
                .map((c) => (
                  <li key={c.id}>
                    <Link href={`/commander#${c.id}`}>{c.name}</Link>
                  </li>
                ))}
            </ul>
          </div>
          <div>
            <h3 className={s.h}>Horaires</h3>
            <ul className={s.hours}>
              {hours.map((h) => (
                <li key={h.day}>
                  <span>{h.day}</span>
                  <span>{h.label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className={s.h}>Livraison</h3>
            <ul className={s.links}>
              <li>
                <a href={site.delivery.uberEats} target="_blank" rel="noopener noreferrer">
                  Uber Eats
                </a>
              </li>
              <li>
                <a href={site.delivery.deliveroo} target="_blank" rel="noopener noreferrer">
                  Deliveroo
                </a>
              </li>
              <li>
                <Link href="/#avis">Avis Google</Link>
              </li>
              <li>
                <Link href="/#nous-trouver">Nous trouver</Link>
              </li>
            </ul>
          </div>
        </nav>
      </div>

      <div className={`container ${s.contact}`}>
        <div className={s.contactItems}>
          <a href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
              <circle cx="12" cy="9.5" r="2.5" />
            </svg>
            {fullAddress}
          </a>
          {site.phone && (
            <a href={`tel:${site.phone.replace(/\s/g, "")}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
              </svg>
              {site.phone}
            </a>
          )}
          <span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.4 7.2 17l.9-5.4L4.2 7.7l5.4-.8Z" />
            </svg>
            100&nbsp;% halal
          </span>
        </div>
        {socials.length > 0 && (
          <ul className={s.socials}>
            {socials.map(([name, url]) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noopener noreferrer" aria-label={name}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {SOCIAL_ICONS[name]}
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={s.giant} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={site.media.logoLarge} alt="" width={800} height={691} loading="lazy" />
      </div>

      <div className={s.bottom}>
        <div className={`container ${s.bottomInner}`}>
          <span>
            © {new Date().getFullYear()} {site.name} · Jarville-la-Malgrange
          </span>
          <nav aria-label="Liens légaux" className={s.legal}>
            <Link href="/mentions-legales">Mentions légales</Link>
            <Link href="/cgv">CGV</Link>
            <Link href="/confidentialite">Confidentialité</Link>
          </nav>
          <BackToTop className={s.toTop} />
        </div>
      </div>
    </footer>
  );
}
