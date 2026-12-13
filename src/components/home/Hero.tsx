"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "@/content/site";
import s from "./Hero.module.css";

gsap.registerPlugin(ScrollTrigger);

const ROWS = ["Pizza", "Smash", "Burger", "Panuzzo"];

/** Trois traits néon rouges qui « claquent » autour d'un produit (comme sur le visuel). */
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

  // Au scroll : les mots en contour s'écartent, les produits remontent
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.4 },
      });
      gsap.utils.toArray<HTMLElement>(`.${s.row}`).forEach((row, i) => {
        const dir = i % 2 ? 1 : -1;
        tl.to(row.querySelectorAll(`.${s.ghosts}`), { xPercent: 12 * dir, ease: "none" }, 0);
      });
      tl.to(`.${s.pizza}`, { yPercent: -45, rotate: -14, ease: "none" }, 0)
        .to(`.${s.panu}`, { yPercent: -25, rotate: 8, ease: "none" }, 0)
        .to(`.${s.logo}`, { yPercent: -30, rotate: 6, ease: "none" }, 0);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className={`${s.hero} ${armed ? s.armed : ""}`} aria-labelledby="hero-title">
      <div className={s.inner}>
        <p className={`eyebrow ${s.eyebrow} ${s.anim}`} style={{ ["--d" as string]: 0.05 }}>
          Fast-food halal · Jarville-la-Malgrange
        </p>

        <div className={s.board}>
          <h1 id="hero-title" className={s.words}>
            {ROWS.map((w, i) => (
              <span key={w} className={s.row}>
                <span className={`${s.ghosts} ${s.left}`} aria-hidden="true">
                  <span className={`${s.ghostsIn} ${s.anim}`} style={{ ["--d" as string]: 0.35 + i * 0.07 }}>
                    <span className={s.ghost}>{w}</span>
                    <span className={s.ghost}>{w}</span>
                  </span>
                </span>
                <span className={`${s.bold} ${s.anim}`} style={{ ["--d" as string]: 0.12 + i * 0.08 }}>
                  {w}
                </span>
                <span className={`${s.ghosts} ${s.right}`} aria-hidden="true">
                  <span className={`${s.ghostsIn} ${s.anim}`} style={{ ["--d" as string]: 0.35 + i * 0.07 }}>
                    <span className={s.ghost}>{w}</span>
                    <span className={s.ghost}>{w}</span>
                  </span>
                </span>
              </span>
            ))}
          </h1>

          <div className={s.pizza}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={site.media.heroPizza} alt="" className={s.food} style={{ ["--d" as string]: 0.5 }} width={269} height={229} fetchPriority="high" />
          </div>
          <div className={s.panu}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={site.media.heroPanuozzo} alt="" className={s.food} style={{ ["--d" as string]: 0.62 }} width={282} height={161} />
          </div>
          <div className={s.logo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={site.media.logoLarge} alt="Le 43" className={s.food} style={{ ["--d" as string]: 0.4 }} width={800} height={691} />
          </div>

          <Sparks className={s.sparksPizza} d={0.9} />
          <Sparks className={s.sparksLogo} d={1.05} />
          <Sparks className={s.sparksPanu} d={1.2} />

          {/* Points de passage du néon (voir NeonTrail) */}
          <span className={`${s.pt} ${s.pt0}`} data-trail="at" aria-hidden="true" />
          <span className={`${s.pt} ${s.pt1}`} data-trail="at" aria-hidden="true" />
          <span className={`${s.pt} ${s.pt2}`} data-trail="at" data-trail-loop="62" aria-hidden="true" />
          <span className={`${s.pt} ${s.pt3}`} data-trail="at" aria-hidden="true" />
          <span className={`${s.pt} ${s.pt4}`} data-trail="at" data-trail-loop="56" aria-hidden="true" />
        </div>

        <div className={`${s.ctas} ${s.anim}`} style={{ ["--d" as string]: 0.6 }}>
          <Link href="/commander" className="btn btn-primary">
            Commander
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <Link href="/commander" className="btn btn-ghost">
            Voir la carte
          </Link>
        </div>
      </div>
      <span className={s.exit} data-trail="at" data-trail-min aria-hidden="true" />
    </section>
  );
}
