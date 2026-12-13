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
          <Image src={p.src} alt={p.caption} fill sizes="280px" />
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
  return (
    <section id="avis" className={s.section} aria-labelledby="avis-title">
      <div className={`container ${s.head}`} data-trail="right" data-trail-offset="40" data-trail-loop="80">
        <div data-reveal>
          <p className="eyebrow">Avis Google</p>
          <h2 id="avis-title" className="section-title">
            Ils en parlent <br />
            <span className="script neon-text-1">mieux que nous</span>
          </h2>
        </div>
        <a className={s.score} href={site.google.url} target="_blank" rel="noopener noreferrer" data-reveal style={{ ["--reveal-delay" as string]: ".15s" }}>
          <GoogleG className={s.scoreG} />
          <div>
            <div className={s.scoreLine}>
              <strong>{site.google.rating.toLocaleString("fr-FR")}</strong>
              <Stars value={site.google.rating} />
            </div>
            <span>{site.google.count} avis sur Google →</span>
          </div>
        </a>
      </div>

      <div className={s.rows}>
        <MarqueeRow direction={1} speed={34} className={s.rowA} label="Avis clients, rangée 1">
          {reviewsRowA.map((r, i) => (
            <ReviewCard key={i} r={r} i={i} />
          ))}
        </MarqueeRow>
        <MarqueeRow direction={-1} speed={46} className={s.rowB} label="Photos des clients">
          {reviewPhotos.map((p, i) => (
            <PhotoCard key={i} p={p} i={i} />
          ))}
        </MarqueeRow>
        <MarqueeRow direction={1} speed={28} className={s.rowC} label="Avis clients, rangée 2">
          {reviewsRowB.map((r, i) => (
            <ReviewCard key={i} r={r} i={i + 3} />
          ))}
        </MarqueeRow>
      </div>

      <p className={`container ${s.hint}`}>
        <span aria-hidden="true">⟷</span> Attrape une rangée et lance-la
      </p>
    </section>
  );
}
