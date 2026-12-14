"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "@/content/site";
import s from "./Manifesto.module.css";

gsap.registerPlugin(ScrollTrigger);

/** Texte provisoire : le texte définitif sera fourni par Le 43. */
const TEXT =
  "On écrase nos steaks sur la plaque brûlante, on étale la pâte maison de nos pizzas et panuozzo, et on sert le tout 100 % halal.";

/** « 100 % » ne doit jamais être séparé de son nombre. */
const WORDS = TEXT.replace(/ %/g, " %").split(" ");
const HALF = Math.ceil(WORDS.length / 2);

/** Une ligne = une demi-ligne à gauche de la vidéo + sa suite à droite. */
type Row = { left: number[]; right: number[] };

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Remplit les lignes dans l'ordre de lecture : moitié gauche, puis moitié droite,
 * puis ligne suivante. `widths` = largeur de chaque mot, `space` = largeur d'une espace.
 */
function layoutRows(widths: number[], space: number, half: number): Row[] {
  const rows: Row[] = [];
  let row: Row = { left: [], right: [] };
  let side: "left" | "right" = "left";
  let used = 0;
  widths.forEach((w, i) => {
    if (row[side].length && used + space + w > half) {
      if (side === "left") side = "right";
      else {
        rows.push(row);
        row = { left: [], right: [] };
        side = "left";
      }
      used = 0;
    }
    used += (row[side].length ? space : 0) + w;
    row[side].push(i);
  });
  rows.push(row);
  return rows;
}

function Words({ idx }: { idx: number[] }) {
  return (
    <>
      {idx.map((i, j) => (
        <Fragment key={i}>
          <span className={s.w}>{WORDS[i]}</span>
          {j < idx.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

const range = (a: number, b: number) => Array.from({ length: b - a }, (_, k) => a + k);

/**
 * Vidéo verticale au cœur du texte.
 * - Fichier MP4 (`storyVideo.src`) : lecture automatique, muette et en boucle, en permanence.
 * - Sinon, lecteur Instagram recadré sur la vidéo seule (lecture au clic : Instagram n'autorise pas l'autoplay).
 */
function StoryVideo() {
  const { instagram, src, poster, credit } = site.media.storyVideo;
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduce(rm);
    if (rm) return;
    v.muted = true;
    let started = false;
    const start = () => {
      started = true;
      v.play().catch(() => {});
    };
    // Rien n'est téléchargé avant l'approche de la section (preload="none") ;
    // ensuite, lecture muette en boucle, sans arrêt
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          start();
          io.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(v);
    // Relance si le navigateur l'a mise en pause (onglet masqué, économie d'énergie…)
    const resume = () => {
      if (started && document.visibilityState === "visible" && v.paused) v.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", resume);
    v.addEventListener("pause", resume);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", resume);
      v.removeEventListener("pause", resume);
    };
  }, []);

  const handle = credit.match(/@[\w.]+/)?.[0];
  const caption =
    credit &&
    (instagram ? (
      <a className={s.credit} href={instagram} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
        </svg>
        {handle ?? credit} sur Instagram
      </a>
    ) : (
      <span className={s.credit}>{credit}</span>
    ));

  if (src) {
    return (
      <figure className={s.video}>
        <div className={s.frame}>
          <video
            ref={ref}
            src={src}
            poster={poster || undefined}
            muted={muted}
            loop
            playsInline
            preload="none"
            controls={reduce}
            aria-label={credit ? `Vidéo de ${credit} au 43` : "Vidéo au 43"}
          />
          {!reduce && (
            <button
              type="button"
              className={`${s.sound} ${muted ? s.isMuted : ""}`}
              onClick={() => {
                const v = ref.current;
                if (!v) return;
                v.muted = !v.muted;
                setMuted(v.muted);
                v.play().catch(() => {});
              }}
              aria-pressed={!muted}
              aria-label={muted ? "Activer le son" : "Couper le son"}
            >
              {muted ? (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d="m22 9-6 6M16 9l6 6" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
                </svg>
              )}
              <span aria-hidden="true">{muted ? "Activer le son" : "Couper le son"}</span>
            </button>
          )}
        </div>
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  }

  if (instagram) {
    return (
      <figure className={s.video}>
        <div className={`${s.frame} ${s.insta}`}>
          <iframe
            src={`${instagram.replace(/\/?$/, "/")}embed/`}
            title={credit ? `Vidéo Instagram de ${credit} au 43` : "Vidéo Instagram au 43"}
            loading="lazy"
            scrolling="no"
            allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
            allowFullScreen
          />
        </div>
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  }

  return (
    <figure className={s.video}>
      <div className={`${s.frame} ${s.placeholder}`}>
        <span className={s.play} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
            <path d="M8 5.5v13l11-6.5-11-6.5Z" />
          </svg>
        </span>
      </div>
      <figcaption>
        <span className={s.credit}>La vidéo arrive bientôt</span>
      </figcaption>
    </figure>
  );
}

/**
 * « Notre histoire » : chaque ligne du texte est coupée en son milieu par la vidéo,
 * et la lecture continue de gauche à droite, ligne après ligne. Les mots s'allument au scroll.
 */
export function Manifesto() {
  const root = useRef<HTMLElement>(null);
  const story = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<Row[] | null>(null);

  const relayout = useCallback(() => {
    const box = story.current;
    const m = measure.current;
    if (!box || !m) return;
    const video = box.querySelector<HTMLElement>(`.${s.video}`);
    const gap = parseFloat(getComputedStyle(box).columnGap) || 0;
    const half = (box.clientWidth - (video?.offsetWidth ?? 0) - 2 * gap) / 2 - 2;
    const spans = Array.from(m.children) as HTMLElement[];
    const space = spans[spans.length - 1].getBoundingClientRect().width;
    const widths = spans.slice(0, -1).map((el) => el.getBoundingClientRect().width);
    // Trop étroit (mobile) : le texte passe au-dessus et en dessous de la vidéo
    if (half < Math.max(...widths) * 1.35) {
      setRows(null);
      return;
    }
    const next = layoutRows(widths, space, half);
    setRows((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);

  useIsoLayoutEffect(() => {
    relayout();
    const ro = new ResizeObserver(() => relayout());
    if (story.current) ro.observe(story.current);
    document.fonts?.ready.then(relayout);
    return () => ro.disconnect();
  }, [relayout]);

  // Les mots s'allument au fil du scroll (relancé quand la mise en lignes change)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        `.${s.story} .${s.w}`,
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: { trigger: `.${s.story}`, start: "top 78%", end: "bottom 60%", scrub: 0.6 },
        },
      );
    }, root);
    return () => ctx.revert();
  }, [rows]);

  return (
    <section ref={root} id="notre-histoire" className={s.section} aria-label="Notre histoire">
      <div className="container">
        <span data-trail="center" data-trail-offset="-40" aria-hidden="true" />
        <p className="sr-only">{TEXT}</p>

        {/* Gabarit invisible : mesure chaque mot avec la vraie police */}
        <div ref={measure} className={`${s.text} ${s.measure}`} aria-hidden="true">
          {WORDS.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
          <span>&nbsp;</span>
        </div>

        <div
          ref={story}
          className={`${s.story} ${rows ? s.split : s.stack}`}
          style={rows ? ({ "--rows": rows.length } as React.CSSProperties) : undefined}
        >
          {rows ? (
            rows.map((r, i) => (
              <Fragment key={i}>
                <span className={`${s.text} ${s.left}`} style={{ gridRow: i + 2 }} aria-hidden="true">
                  <Words idx={r.left} />
                </span>
                <span className={`${s.text} ${s.right}`} style={{ gridRow: i + 2 }} aria-hidden="true">
                  <Words idx={r.right} />
                </span>
              </Fragment>
            ))
          ) : (
            <span className={`${s.text} ${s.top}`} aria-hidden="true">
              <Words idx={range(0, HALF)} />
            </span>
          )}
          <StoryVideo />
          {!rows && (
            <span className={`${s.text} ${s.bottom}`} aria-hidden="true">
              <Words idx={range(HALF, WORDS.length)} />
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
