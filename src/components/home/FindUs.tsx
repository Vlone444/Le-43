import { fullAddress, hoursForDisplay, mapsDirectionsUrl, mapsEmbedUrl, site, wazeUrl } from "@/content/site";
import s from "./FindUs.module.css";

export function FindUs() {
  const hours = hoursForDisplay();
  return (
    <section id="nous-trouver" className={s.section} aria-labelledby="trouver-title">
      <div className="container">
        <div className={s.head} data-trail="left" data-trail-offset="30">
          <p className="eyebrow" data-reveal>
            Où nous trouver
          </p>
          <h2 id="trouver-title" className="section-title" data-reveal>
            Le 43, <span className="neon-text-2">c&apos;est ici</span>
          </h2>
        </div>

        <div className={s.grid}>
          <div className={s.map} data-reveal>
            <iframe
              title={`Carte : Le 43, ${fullAddress}`}
              src={mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <div className={s.pin} aria-hidden="true">
              <span>LE 43</span>
            </div>
          </div>

          <div className={s.info}>
            <div className={`${s.block} ${s.addr}`} data-reveal>
              <h3>Adresse</h3>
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
                {site.phone && (
                  <a className="btn btn-ghost btn-sm" href={`tel:${site.phone.replace(/\s/g, "")}`}>
                    Appeler
                  </a>
                )}
              </div>
            </div>

            <div className={`${s.block} ${s.parking}`} data-reveal data-trail="right" data-trail-offset="10">
              <span className={s.p} aria-hidden="true">
                P
              </span>
              <div>
                <h3>{site.parking.title}</h3>
                <p>{site.parking.details}</p>
                <span className="chip chip-neon-2">{site.parking.walk}</span>
              </div>
            </div>

            <div className={s.block} data-reveal>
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
        </div>
      </div>
    </section>
  );
}
