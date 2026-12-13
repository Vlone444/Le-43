"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BurgerArt } from "@/components/neon/BurgerArt";
import { CrownPath, NeonCrown } from "@/components/neon/NeonIcons";
import { productsById } from "@/content/menu";
import { eur } from "@/lib/money";
import { site } from "@/content/site";
import s from "./Hero.module.css";

gsap.registerPlugin(ScrollTrigger);

const signature = productsById.get("le-43-authentique");

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);

  // La couronne se dessine une fois le préchargeur terminé
  useEffect(() => {
    if (document.documentElement.dataset.preloaded) {
      setArmed(true);
      return;
    }
    const go = () => window.setTimeout(() => setArmed(true), 350);
    window.addEventListener("le43:preloaded", go, { once: true });
    return () => window.removeEventListener("le43:preloaded", go);
  }, []);

  // Parallaxe au scroll
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
      tl.to(`.${s.burger}`, { yPercent: -18, scale: 0.92, ease: "none" }, 0)
        .to(`.${s.crownWrap}`, { yPercent: -60, rotate: -14, ease: "none" }, 0)
        .to(`.${s.bigWord}`, { yPercent: 30, opacity: 0.25, ease: "none" }, 0)
        .to(`.${s.floor}`, { opacity: 0, ease: "none" }, 0);
    }, root);
    return () => ctx.revert();
  }, []);

  // Légère inclinaison au mouvement de la souris
  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia("(pointer: coarse)").matches) return;
    const xTo = gsap.quickTo(el, "rotateY", { duration: 0.8, ease: "power3" });
    const yTo = gsap.quickTo(el, "rotateX", { duration: 0.8, ease: "power3" });
    const onMove = (e: PointerEvent) => {
      xTo((e.clientX / window.innerWidth - 0.5) * 10);
      yTo(-(e.clientY / window.innerHeight - 0.5) * 8);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <section ref={root} className={s.hero} aria-labelledby="hero-title">
      <div className={s.floor} aria-hidden="true">
        <div className={s.floorGrid} />
      </div>
      <div className={s.sun} aria-hidden="true" />

      <div className={s.bigWord} aria-hidden="true">
        SMASH
      </div>

      <div className={s.stageWrap}>
        <div ref={stage} className={s.stage}>
          <div className={s.burger}>
            {site.media.heroBurger ? (
              <Image src={site.media.heroBurger} alt="Smash burger du 43" width={900} height={740} priority className={s.burgerImg} />
            ) : (
              <BurgerArt className={s.burgerImg} />
            )}
          </div>
          <div className={`${s.crownWrap} ${armed ? "draw-now" : "draw-wait"}`}>
            <NeonCrown className={`${s.crown} ${armed ? s.crownOn : ""}`} />
          </div>
          <span className={`${s.spark} ${s.spark1}`} aria-hidden="true" />
          <span className={`${s.spark} ${s.spark2}`} aria-hidden="true" />
          <span className={`${s.spark} ${s.spark3}`} aria-hidden="true" />
        </div>
      </div>

      <div className={`container ${s.content}`}>
        <p className={`eyebrow ${s.eyebrow}`}>Fast-food halal · Jarville-la-Malgrange</p>
        <h1 id="hero-title" className={s.title}>
          Ici, le smash <br />
          est <span className={`script ${s.roi}`}>roi.</span>
        </h1>
        <p className={s.lead}>Smash burgers croustillants, panuozzo à la pâte maison, pizzas généreuses. Commande en ligne, récupère sur place.</p>
        <div className={s.ctas}>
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

      <ul className={s.tags} aria-label="Points forts">
        <li className={s.tag1}>100 % Halal</li>
        <li className={s.tag2}>Pâte maison</li>
      </ul>

      {signature && (
        <aside className={s.card} aria-label="Le burger signature">
          <div className={s.cardTop}>
            <span className={s.cardBadge}>
              <svg viewBox="586 214 510 400" fill="none" stroke="currentColor" strokeWidth="34" strokeLinejoin="round" aria-hidden="true">
                <CrownPath />
              </svg>
              Signature
            </span>
            <span className={s.cardHalal}>100 % halal</span>
          </div>
          <h2>{signature.name}</h2>
          <p>{signature.description}</p>
          <div className={s.cardFoot}>
            <span className={s.cardPrice}>{eur(signature.price)}</span>
            <Link href={`/commander?produit=${signature.id}`} className={s.cardAdd} aria-label={`Commander ${signature.name}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </Link>
          </div>
        </aside>
      )}

      <div className={s.scrollHint} aria-hidden="true">
        <span />
        Scroll
      </div>
    </section>
  );
}
