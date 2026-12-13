"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import s from "./Manifesto.module.css";

gsap.registerPlugin(ScrollTrigger);

/** Texte provisoire : le texte définitif sera fourni par Le 43. */
const TEXT =
  "On écrase nos steaks sur la plaque brûlante, on étale la pâte maison de nos pizzas et panuozzo, et on sert le tout 100 % halal.";

/** Phrase manifeste : les mots s'allument un à un au fil du scroll. */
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
          scrollTrigger: { trigger: `.${s.text}`, start: "top 82%", end: "bottom 48%", scrub: 0.6 },
        },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className={s.section} aria-labelledby="manifeste-title">
      <div className="container">
        <p className="eyebrow" id="manifeste-title" data-trail="center" data-trail-offset="-40">
          Pourquoi Le 43
        </p>
        <p className={s.text}>
          {TEXT.split(" ").map((w, j) => (
            <span key={j} className={s.w}>
              {w}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
