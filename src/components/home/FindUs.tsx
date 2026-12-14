import { fullAddress, mapsDirectionsUrl, mapsEmbedUrl, parkingDirectionsUrl, site } from "@/content/site";
import s from "./FindUs.module.css";

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export function FindUs() {
  return (
    <section id="nous-trouver" className={s.section} aria-labelledby="trouver-title">
      <div className="container">
        <div className={s.head} data-trail="left" data-trail-offset="30">
          <h2 id="trouver-title" className="section-title" data-reveal>
            Le 43, <span className="neon-text-2">c&apos;est ici</span>
          </h2>
        </div>

        <div className={s.grid}>
          {/* Carte zoomée : le restaurant et le parking sont visibles ensemble */}
          <div className={s.map} data-reveal>
            <iframe
              title={`Carte : Le 43, ${fullAddress}, et le parking`}
              src={mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>

          <div className={s.info}>
            <figure className={s.front} data-reveal>
              <img
                src={site.media.storefront}
                alt={`La devanture du 43, ${fullAddress}`}
                width={1000}
                height={1333}
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <a className={`btn btn-primary ${s.go}`} href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer">
                  S&apos;y rendre <Arrow />
                </a>
              </figcaption>
            </figure>

            <div className={`${s.block} ${s.parking}`} data-reveal data-trail="right" data-trail-offset="10">
              <span className={s.p} aria-hidden="true">
                P
              </span>
              <div>
                <h3>{site.parking.title}</h3>
                <p className={s.paddr}>{site.parking.address}</p>
                <div className={s.actions}>
                  <a className="btn btn-ghost btn-sm" href={parkingDirectionsUrl} target="_blank" rel="noopener noreferrer">
                    Google Maps
                  </a>
                  <span className="chip chip-neon-2">{site.parking.walk}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
