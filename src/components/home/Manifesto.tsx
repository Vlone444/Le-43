"use client";

import { Fragment, useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { NeonFood, NeonCrown } from "@/components/neon/NeonIcons";
import type { Illustration } from "@/content/menu";
import { site } from "@/content/site";
import s from "./Manifesto.module.css";

gsap.registerPlugin(ScrollTrigger);

type Part = string | { pill: Illustration | "crown"; label: string };

/** Phrase manifeste : les mots s'allument au fil du scroll, avec des pastilles visuelles. */
const TEXT: Part[] = [
  "On écrase nos steaks",
  { pill: "burger", label: "smash burger" },
  "sur la plaque brûlante, on étale la pâte maison",
  { pill: "pizza", label: "pizza" },
  "de nos pizzas et panuozzo, et on sert le tout",
  { pill: "crown", label: "couronne" },
  "100 % halal.",
];

const STATS = [
  { k: "100 %", t: "Halal", d: "Viandes et produits halal, du steak au bacon de bœuf. Venez en famille l'esprit tranquille." },
  { k: String(site.google.count), t: "Avis Google", d: `Une note de ${String(site.google.rating).replace(".", ",")} sur 5. Merci à vous, on compte bien la garder.` },
  { k: `~${site.ordering.prepMinutes}'`, t: "Prêt à récupérer", d: "Commande et paie en ligne, choisis ton heure, passe récupérer. Zéro attente." },
];

function Pill({ kind, label }: { kind: Illustration | "crown"; label: string }) {
  return (
    <span className={`${s.pill} ${kind === "crown" ? s.pillCrown : kind === "pizza" ? s.pill2 : ""}`} role="img" aria-label={label}>
      {kind === "crown" ? <NeonCrown className={s.pillIcon} /> : <NeonFood kind={kind} tone={kind === "pizza" ? 2 : 1} className={s.pillIcon} />}
    </span>
  );
}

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
          {TEXT.map((part, i) =>
            typeof part === "string" ? (
              <Fragment key={i}>
                {part.split(" ").map((w, j) => (
                  <span key={j} className={s.w}>
                    {w}{" "}
                  </span>
                ))}
              </Fragment>
            ) : (
              <Fragment key={i}>
                <span className={s.w}>
                  <Pill kind={part.pill} label={part.label} />
                </span>{" "}
              </Fragment>
            ),
          )}
        </p>

        <ul className={s.stats}>
          {STATS.map((st, i) => (
            <li key={st.t} data-reveal style={{ ["--reveal-delay" as string]: `${i * 0.1}s` }}>
              <span className={`${s.k} ${s[`k${i}`]}`}>{st.k}</span>
              <h3>{st.t}</h3>
              <p>{st.d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
