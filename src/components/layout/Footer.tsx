import Link from "next/link";
import { categories, categoryHref } from "@/content/menu";
import { hoursForDisplay, site } from "@/content/site";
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

/** Pied de page : dégradé bleu profond → flammes (DA officielle).
 *  Liens du site en haut ; en bas : mentions légales et copyright à gauche,
 *  grand logo au centre, horaires à droite. */
export function Footer() {
  const hours = hoursForDisplay();
  const socials = Object.entries(site.socials).filter(([, url]) => url);
  return (
    <footer className={s.footer}>
      <nav className={`container ${s.top}`} aria-label="Plan du site">
        <div className={s.group}>
          <h3 className={s.h}>Manger</h3>
          <ul className={s.links}>
            <li>
              <Link href="/commander">Toute la carte</Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={categoryHref(c.id)}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className={s.group}>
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
          </ul>
        </div>
        <div className={s.group}>
          <h3 className={s.h}>Le 43</h3>
          <ul className={s.links}>
            <li>
              <a href={site.google.url} target="_blank" rel="noopener noreferrer">
                Avis Google
              </a>
            </li>
            <li>
              <Link href="/infos-pratiques">Infos pratiques</Link>
            </li>
            <li>
              <Link href="/#nous-trouver">Nous trouver</Link>
            </li>
            <li>
              <Link href="/contact">Contact</Link>
            </li>
          </ul>
        </div>
      </nav>

      <div className={`container ${s.base}`}>
        <div className={s.left}>
          <nav aria-label="Liens légaux" className={s.legal}>
            <Link href="/mentions-legales">Mentions légales</Link>
            <Link href="/cgv">CGV</Link>
            <Link href="/confidentialite">Confidentialité</Link>
            <Link href="/cuisine" prefetch={false} rel="nofollow">
              Dashboard
            </Link>
          </nav>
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
          <p className={s.copy}>
            © {new Date().getFullYear()} {site.name} · Jarville-la-Malgrange
          </p>
          <BackToTop className={s.toTop} />
        </div>

        <div className={s.giant} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={site.media.logoLarge} alt="" width={800} height={691} loading="lazy" />
        </div>

        <div className={s.right}>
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
      </div>
    </footer>
  );
}
