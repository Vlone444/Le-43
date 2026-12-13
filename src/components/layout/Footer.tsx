import Link from "next/link";
import { fullAddress, hoursForDisplay, mapsDirectionsUrl, site } from "@/content/site";
import { Logo } from "./Logo";
import { PaletteSwitcher } from "./PaletteSwitcher";
import s from "./Footer.module.css";

export function Footer() {
  const hours = hoursForDisplay();
  return (
    <footer className={s.footer}>
      <div className={s.glowLine} aria-hidden="true" />
      <div className={`container ${s.grid}`}>
        <div className={s.brand}>
          <Logo size="lg" />
          <p>
            Smash burgers, panuozzo et pizzas à Jarville-la-Malgrange. <strong>100 % halal.</strong>
          </p>
          <div className={s.badges}>
            <span className="chip chip-neon-2">Halal</span>
            <span className="chip">Click &amp; collect</span>
            <span className="chip">Pâte maison</span>
          </div>
        </div>

        <div>
          <h3 className={s.h}>Adresse</h3>
          <p className={s.p}>{fullAddress}</p>
          <a className={s.a} href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer">
            Itinéraire →
          </a>
          {site.phone && (
            <a className={s.a} href={`tel:${site.phone.replace(/\s/g, "")}`}>
              {site.phone}
            </a>
          )}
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
          <h3 className={s.h}>Commander</h3>
          <Link className={s.a} href="/commander">
            Sur le site (à emporter)
          </Link>
          <a className={s.a} href={site.delivery.uberEats} target="_blank" rel="noopener noreferrer">
            Livraison Uber Eats
          </a>
          <a className={s.a} href={site.delivery.deliveroo} target="_blank" rel="noopener noreferrer">
            Livraison Deliveroo
          </a>
        </div>
      </div>

      <div className={`container ${s.bottom}`}>
        <span>© {new Date().getFullYear()} {site.name} · Jarville-la-Malgrange</span>
        <nav aria-label="Liens légaux">
          <Link href="/mentions-legales">Mentions légales</Link>
          <Link href="/cgv">CGV</Link>
          <Link href="/confidentialite">Confidentialité</Link>
        </nav>
        <PaletteSwitcher />
      </div>
    </footer>
  );
}
