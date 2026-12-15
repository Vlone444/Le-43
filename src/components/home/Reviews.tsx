import { GoogleG, NeonFood, Stars } from "@/components/neon/NeonIcons";
import { reviewPhotos, reviewsRowA, reviewsRowB, type Review, type ReviewPhoto } from "@/content/reviews";
import { site } from "@/content/site";
import Image from "next/image";
import { MarqueeRow } from "./MarqueeRow";
import s from "./Reviews.module.css";

const AVATAR_COLORS = ["#e8710a", "#1a73e8", "#d93025", "#188038", "#9334e6", "#c5221f", "#007b83"];

function ReviewCard({ r, i }: { r: Review; i: number }) {
  const color = r.avatarColor ?? AVATAR_COLORS[i % AVATAR_COLORS.length];
  return (
    <article className={s.card} style={{ ["--tilt" as string]: `${(i % 3) - 1}deg` }}>
      <header className={s.cardHead}>
        <span className={s.avatar} style={{ background: color }} aria-hidden="true">
          {r.author.charAt(0)}
        </span>
        <div className={s.who}>
          <strong>{r.author}</strong>
          <span>{r.date}</span>
        </div>
        <GoogleG className={s.g} />
      </header>
      <div className={s.rating}>
        <Stars value={r.rating} />
        {r.sample && <span className="chip chip-sample">Exemple</span>}
      </div>
      <p className={s.text}>{r.text}</p>
    </article>
  );
}

function PhotoCard({ p, i }: { p: ReviewPhoto; i: number }) {
  return (
    <figure className={s.photo} style={{ ["--tilt" as string]: `${i % 2 ? 2.5 : -2.5}deg` }}>
      <div className={s.photoImg}>
        {p.src ? (
          <Image src={p.src} alt={`${p.caption} — photo d\u2019un client`} fill sizes="(max-width: 700px) 190px, 230px" />
        ) : (
          <NeonFood kind={p.illustration} tone={i % 2 ? 2 : 1} className={s.photoIcon} />
        )}
        {p.sample && <span className={`chip chip-sample ${s.photoChip}`}>Exemple</span>}
      </div>
      <figcaption>
        <strong>{p.caption}</strong>
        <span>{p.author}</span>
      </figcaption>
    </figure>
  );
}

export function Reviews() {
  // Les exemples (sample: true) ne sont jamais publiés : seuls les vrais avis s'affichent.
  const rowA = reviewsRowA.filter((r) => !r.sample);
  const rowB = reviewsRowB.filter((r) => !r.sample);
  const photos = reviewPhotos.filter((p) => !p.sample);
  const hasContent = rowA.length + rowB.length + photos.length > 0;
  const { rating, count, url } = site.google;

  return (
    <section id="avis" className={`${s.section} ${hasContent ? "" : s.compact}`} aria-labelledby="avis-title">
      <div className={`container ${s.head}`} data-trail="right" data-trail-offset="40" data-trail-loop="80">
        <div data-reveal>
          <h2 id="avis-title" className="section-title">
            Ils en parlent <br />
            <span className="script neon-text-1">mieux que nous</span>
          </h2>
          {!hasContent && <p className={s.lead}>Tu es déjà passé au 43 ? Lis ce que les clients en disent, ou laisse ton avis sur notre fiche Google.</p>}
        </div>
        <a className={s.score} href={url} target="_blank" rel="noopener noreferrer" data-reveal style={{ ["--reveal-delay" as string]: ".15s" }}>
          <GoogleG className={s.scoreG} />
          <div>
            {rating != null ? (
              <div className={s.scoreLine}>
                <strong>{rating.toLocaleString("fr-FR")}</strong>
                <Stars value={rating} />
              </div>
            ) : (
              <strong className={s.scoreText}>Nos avis Google</strong>
            )}
            <span>{count != null ? `${count} avis sur Google →` : "Voir la fiche et laisser un avis →"}</span>
          </div>
        </a>
      </div>

      {hasContent && (
        <div className={s.rows}>
          {rowA.length > 0 && (
            <MarqueeRow direction={1} speed={34} className={`${s.rowA} ${photos.length ? s.withPhotos : ""}`} label="Avis clients, rangée 1">
              {rowA.map((r, i) => (
                <ReviewCard key={i} r={r} i={i} />
              ))}
            </MarqueeRow>
          )}
          {photos.length > 0 && (
            <MarqueeRow direction={-1} speed={46} className={s.rowB} label="Photos des clients">
              {photos.map((p, i) => (
                <PhotoCard key={i} p={p} i={i} />
              ))}
            </MarqueeRow>
          )}
          {rowB.length > 0 && (
            <MarqueeRow direction={1} speed={28} className={`${s.rowC} ${photos.length ? "" : s.rowCAlone}`} label="Avis clients, rangée 2">
              {rowB.map((r, i) => (
                <ReviewCard key={i} r={r} i={i + 3} />
              ))}
            </MarqueeRow>
          )}
        </div>
      )}
    </section>
  );
}
