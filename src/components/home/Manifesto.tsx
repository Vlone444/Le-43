"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "@/content/site";
import s from "./Manifesto.module.css";

gsap.registerPlugin(ScrollTrigger);

/** Texte provisoire : le texte définitif sera fourni par Le 43. */
const TEXT =
  "On écrase nos steaks sur la plaque brûlante, on étale la pâte maison de nos pizzas et panuozzo, et on sert le tout 100 % halal.";

/** Le texte est coupé en deux moitiés qui encadrent la vidéo, au centre. */
const WORDS = TEXT.split(" ");
const HALF = Math.ceil(WORDS.length / 2);
const LEFT = WORDS.slice(0, HALF);
const RIGHT = WORDS.slice(HALF);

function Words({ words }: { words: string[] }) {
  return (
    <>
      {words.map((w, j) => (
        <span key={j} className={s.w}>
          {w}{" "}
        </span>
      ))}
    </>
  );
}

/** Vidéo verticale insérée au milieu du texte : lecture muette en boucle quand elle est visible, son au clic. */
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
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  if (instagram) {
    // Lecteur officiel Instagram (iframe chargée seulement à l'approche de la section)
    return (
      <figure className={`${s.video} ${s.insta}`}>
        <iframe
          src={`${instagram.replace(/\/?$/, "/")}embed/`}
          title={credit ? `Vidéo Instagram de ${credit} au 43` : "Vidéo Instagram au 43"}
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
          allowFullScreen
        />
      </figure>
    );
  }

  if (!src) {
    return (
      <figure className={`${s.video} ${s.placeholder}`}>
        <span className={s.play} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor">
            <path d="M8 5.5v13l11-6.5-11-6.5Z" />
          </svg>
        </span>
        <figcaption>Ils ont goûté&nbsp;: la vidéo arrive bientôt</figcaption>
      </figure>
    );
  }

  return (
    <figure className={s.video}>
      <video
        ref={ref}
        src={src}
        poster={poster || undefined}
        muted={muted}
        loop
        playsInline
        preload="metadata"
        controls={reduce}
        aria-label={credit ? `Vidéo de ${credit} au 43` : "Vidéo d'une cliente au 43"}
      />
      {!reduce && (
        <button type="button" className={s.sound} onClick={() => setMuted((m) => !m)} aria-pressed={!muted} aria-label={muted ? "Activer le son" : "Couper le son"}>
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
        </button>
      )}
      {credit && <figcaption>{credit}</figcaption>}
    </figure>
  );
}

/** « Notre histoire » : les mots s'allument un à un au fil du scroll, autour de la vidéo. */
export function Manifesto() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        `.${s.w}`,
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: { trigger: `.${s.story}`, start: "top 80%", end: "bottom 55%", scrub: 0.6 },
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="notre-histoire" className={s.section} aria-label="Notre histoire">
      <div className="container">
        <span data-trail="center" data-trail-offset="-40" aria-hidden="true" />
        <div className={s.story}>
          <p className={`${s.text} ${s.left}`}>
            <Words words={LEFT} />
          </p>
          <StoryVideo />
          <p className={`${s.text} ${s.right}`}>
            <Words words={RIGHT} />
          </p>
        </div>
      </div>
    </section>
  );
}
