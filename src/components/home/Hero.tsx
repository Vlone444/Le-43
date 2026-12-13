"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "@/content/site";
import s from "./Hero.module.css";

gsap.registerPlugin(ScrollTrigger);

/** Les 3 lignes du titre. Chaque mot est répété 7 fois : celui du centre en plein, les autres en contour. */
const LINES = ["Pizza", "Burger", "Panuzzo"];
const REPEAT = 7;
const CENTER = Math.floor(REPEAT / 2);

/** Trois traits néon rouges qui « claquent » autour d'un produit. */
function Sparks({ className, d = 0 }: { className?: string; d?: number }) {
  const rays = [
    { a: 22, len: 34, d: 52 },
    { a: 52, len: 44, d: 56 },
    { a: 84, len: 34, d: 50 },
  ];
  return (
    <svg className={`${s.sparks} ${className ?? ""}`} style={{ ["--d" as string]: d }} viewBox="0 0 100 100" aria-hidden="true">
      {rays.map(({ a, len, d }) => {
        const r = (a * Math.PI) / 180;
        const x = 8 + d * Math.cos(r);
        const y = 92 - d * Math.sin(r);
        return (
          <g key={a} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${-a})`}>
            <rect className={s.sparkTube} x={-len / 2} y="-7" width={len} height="14" rx="7" />
            <rect className={s.sparkCore} x={-len / 2} y="-7" width={len} height="14" rx="7" />
          </g>
        );
      })}
    </svg>
  );
}

const FOODS = [
  { key: "pizza", src: site.media.heroPizza, w: 780, h: 579, d: 0.55, speed: -38, rot: 9 },
  { key: "burger", src: site.media.heroBurger, w: 720, h: 611, d: 0.4, speed: -22, rot: -6 },
  { key: "panu", src: site.media.heroPanuozzo, w: 820, h: 394, d: 0.7, speed: -55, rot: 7 },
] as const;

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const [armed, setArmed] = useState(false);

  // Entrée en scène une fois le préchargeur terminé
  useEffect(() => {
    if (document.documentElement.dataset.preloaded) {
      setArmed(true);
      return;
    }
    const go = () => window.setTimeout(() => setArmed(true), 250);
    window.addEventListener("le43:preloaded", go, { once: true });
    const safety = window.setTimeout(() => setArmed(true), 9000);
    return () => {
      window.removeEventListener("le43:preloaded", go);
      window.clearTimeout(safety);
    };
  }, []);

  // Au scroll (lissé par Lenis) : les lignes glissent en sens alternés,
  // les produits remontent chacun à leur vitesse (parallaxe léger).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.utils.toArray<HTMLElement>(`.${s.track}`).forEach((track, i) => {
        tl.fromTo(track, { x: 0 }, { x: () => (i % 2 ? 1 : -1) * window.innerWidth * 0.22, ease: "none" }, 0);
      });
      FOODS.forEach((f) => {
        tl.to(`.${s[f.key]}`, { yPercent: f.speed, rotate: f.rot, ease: "none" }, 0);
      });
      tl.to(`.${s.script}`, { yPercent: -60, ease: "none" }, 0);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className={`${s.hero} ${armed ? s.armed : ""}`} aria-labelledby="hero-title">
      <div className={s.board}>
        <h1 id="hero-title" className={s.title}>
          <span className="sr-only">Pizza, burger et panuzzo : Le 43, fast-food halal à Jarville-la-Malgrange</span>
          {LINES.map((word, i) => (
            <span key={word} className={s.line} aria-hidden="true">
              <span className={s.track}>
                <span className={s.lineIn} style={{ ["--d" as string]: 0.1 + i * 0.12, ["--from" as string]: i % 2 ? "-60vw" : "60vw" }}>
                  {Array.from({ length: REPEAT }, (_, k) => (
                    <span key={k} className={k === CENTER ? s.main : s.outline}>
                      {word}
                    </span>
                  ))}
                </span>
              </span>
            </span>
          ))}
        </h1>

        <p className={s.script} aria-hidden="true">
          <span className={s.scriptIn} style={{ ["--d" as string]: 0.75 }}>
            C&apos;est royal
          </span>
        </p>

        {FOODS.map((f) => (
          <div key={f.key} className={`${s.food} ${s[f.key]}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={f.src}
              alt=""
              width={f.w}
              height={f.h}
              style={{ ["--d" as string]: f.d }}
              fetchPriority={f.key === "burger" ? "high" : "auto"}
              decoding="async"
            />
          </div>
        ))}

        <Sparks className={s.sparksPizza} d={1.0} />
        <Sparks className={s.sparksBurger} d={1.15} />

        {/* Points de passage du néon (voir NeonTrail) */}
        <span className={`${s.pt} ${s.pt0}`} data-trail="at" aria-hidden="true" />
        <span className={`${s.pt} ${s.pt1}`} data-trail="at" data-trail-loop="64" aria-hidden="true" />
        <span className={`${s.pt} ${s.pt2}`} data-trail="at" aria-hidden="true" />
        <span className={`${s.pt} ${s.pt3}`} data-trail="at" data-trail-loop="56" aria-hidden="true" />
      </div>

      <div className={`${s.cta} ${s.anim}`} style={{ ["--d" as string]: 0.85 }}>
        <span className={s.btnWrap}>
          <Link href="/commander" className={s.btn}>
            Voir la carte
          </Link>
        </span>
        <p className={s.where}>Fast-food halal · Jarville-la-Malgrange</p>
      </div>

      <span className={s.exit} data-trail="at" data-trail-min aria-hidden="true" />
    </section>
  );
}
