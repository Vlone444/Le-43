"use client";

import { useEffect, useRef } from "react";
import s from "./NeonTrail.module.css";

/**
 * Tube néon jaune-orangé (comme sur le visuel du hero) qui se dessine au fil
 * du scroll, serpente entre les sections et fait des boucles.
 *
 * Usage : placer <NeonTrail /> comme premier enfant d'un conteneur en
 * position:relative, et marquer les points de passage avec :
 * - data-trail="left" | "right" | "center"  (bord gauche, bord droit, milieu)
 *   ou data-trail="at" : le point est le centre de l'élément lui-même ;
 * - data-trail-offset : décalage vertical en px (optionnel) ;
 * - data-trail-loop : le tube fait une boucle à ce point (taille en px, 70 par défaut) ;
 * - data-trail-min : le tube est dessiné au moins jusqu'à ce point dès l'arrivée
 *   (utilisé pour que le néon du hero soit visible tout de suite).
 * La pointe du trait suit environ 65 % de la hauteur de l'écran.
 */
export function NeonTrail({ headRatio = 0.65 }: { headRatio?: number }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const host = svg?.parentElement;
    if (!svg || !host) return;
    // Le néon passe derrière le contenu : l'hôte crée son propre contexte d'empilement.
    host.style.isolation = "isolate";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tubes = Array.from(svg.querySelectorAll<SVGPathElement>("[data-tube]"));
    const head = svg.querySelector<SVGGElement>("[data-head]");

    type Sample = { l: number; x: number; y: number; reach: number };
    let len = 0;
    let samples: Sample[] = [];
    let step = 1;
    let hostTop = 0;
    let minY = 0;
    let cur = 0; // longueur dessinée (lissée)
    let introDone = false; // le néon du hero a fini de se dessiner
    let started = reduce || Boolean(document.documentElement.dataset.preloaded);

    const build = () => {
      const w = host.clientWidth;
      const h = host.offsetHeight;
      const rect = host.getBoundingClientRect();
      hostTop = rect.top + window.scrollY;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.style.height = `${h}px`;

      const margin = Math.max(18, Math.min(70, w * 0.045));
      const scale = Math.min(1, Math.max(0.55, w / 1280));
      minY = 0;
      const anchors = Array.from(host.querySelectorAll<HTMLElement>("[data-trail]"))
        .filter((el) => el.offsetParent !== null || el.getClientRects().length > 0)
        .map((el) => {
          const r = el.getBoundingClientRect();
          const side = el.dataset.trail;
          const off = Number(el.dataset.trailOffset || 0);
          const x = side === "at" ? r.left + r.width / 2 - rect.left : side === "left" ? margin : side === "right" ? w - margin : w / 2;
          const y = (side === "at" ? r.top + r.height / 2 : r.top) + window.scrollY - hostTop + off;
          if (el.dataset.trailMin !== undefined) minY = Math.max(minY, y);
          const loop = el.dataset.trailLoop !== undefined ? (Number(el.dataset.trailLoop) || 70) * scale : 0;
          return { x, y, loop };
        })
        .sort((a, b) => a.y - b.y);
      if (anchors.length < 2) return;

      // Tangentes : verticales par défaut ; une boucle entre en descendant
      // dans le sens du trajet et ressort en remontant (forme de « ℓ »).
      const pts = anchors.map((p, i) => {
        if (!p.loop) return { ...p, tin: { x: 0, y: 1 }, tout: { x: 0, y: 1 }, dir: 1 };
        const prev = anchors[i - 1] ?? p;
        const next = anchors[i + 1] ?? p;
        // près d'un bord, la boucle part vers l'intérieur ; sinon dans le sens du trajet
        const dir = p.x < w * 0.15 ? 1 : p.x > w * 0.85 ? -1 : next.x - prev.x < -1 ? -1 : 1;
        const n = Math.hypot(3, 2);
        return { ...p, tin: { x: (3 * dir) / n, y: 2 / n }, tout: { x: (3 * dir) / n, y: -2 / n }, dir };
      });

      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        if (a.loop) {
          // boucle en goutte : départ en bas dans le sens du trajet, retour par l'autre côté
          const r = a.loop;
          d += ` C ${a.x + 2.4 * r * a.dir} ${a.y + 1.6 * r}, ${a.x - 2.4 * r * a.dir} ${a.y + 1.6 * r}, ${a.x} ${a.y}`;
        }
        const b = pts[i + 1];
        if (!b) break;
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const k = Math.max(40, Math.min(dist * 0.5, Math.abs(b.y - a.y) * 0.6 + 40));
        d += ` C ${a.x + a.tout.x * k} ${a.y + a.tout.y * k}, ${b.x - b.tin.x * k} ${b.y - b.tin.y * k}, ${b.x} ${b.y}`;
      }

      tubes.forEach((p) => p.setAttribute("d", d));
      const ref = tubes[0];
      len = ref.getTotalLength();
      const n = Math.max(240, Math.round(len / 8));
      step = len / n;
      let reach = -Infinity;
      samples = Array.from({ length: n + 1 }, (_, i) => {
        const l = step * i;
        const p = ref.getPointAtLength(l);
        reach = Math.max(reach, p.y); // ordonnée maximale atteinte jusque-là (croissante)
        return { l, x: p.x, y: p.y, reach };
      });
      tubes.forEach((p) => (p.style.strokeDasharray = `${len} ${len}`));
      if (reduce) cur = len;
      cur = Math.min(cur, len);
      paint();
    };

    /** Longueur de tracé à dessiner pour que le tube atteigne l'ordonnée y. */
    const lengthForY = (y: number) => {
      if (!samples.length) return 0;
      if (y <= samples[0].reach) return 0;
      if (y >= samples[samples.length - 1].reach) return len;
      let lo = 0;
      let hi = samples.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].reach < y) lo = mid;
        else hi = mid;
      }
      const a = samples[lo];
      const b = samples[hi];
      const f = b.reach === a.reach ? 1 : (y - a.reach) / (b.reach - a.reach);
      return a.l + (b.l - a.l) * f;
    };

    let painted = -1;
    const paint = () => {
      if (!samples.length) return;
      const rounded = Math.round(cur * 2) / 2;
      if (rounded === painted) return;
      painted = rounded;
      tubes.forEach((p) => (p.style.strokeDashoffset = `${len - cur}`));
      if (head) {
        const i = Math.min(samples.length - 1, Math.max(0, Math.round(cur / step)));
        const p = samples[i];
        head.setAttribute("transform", `translate(${p.x} ${p.y})`);
        head.style.opacity = cur > 2 && cur < len - 2 ? "1" : "0";
      }
    };

    const tick = () => {
      if (!samples.length) return;
      if (reduce) {
        cur = len;
      } else if (started) {
        const y = Math.max(minY, window.scrollY + window.innerHeight * headRatio - hostTop);
        const target = lengthForY(y);
        const diff = target - cur;
        // on avance en douceur : lentement à l'arrivée (on voit le tube se dessiner),
        // puis assez vite pour suivre un scroll rapide
        const cap = introDone ? Math.max(46, diff * 0.09) : 40;
        cur += diff > 0 ? Math.min(diff * 0.14, cap) : diff * 0.25;
        if (Math.abs(target - cur) < 0.5) cur = target;
        if (!introDone && cur >= lengthForY(minY) - 1) introDone = true;
      }
      paint();
    };

    let raf = 0;
    const loop = () => {
      tick();
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      started = true;
    };
    window.addEventListener("le43:preloaded", start, { once: true });
    const safety = window.setTimeout(start, 9000);

    build();
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => build());
    ro.observe(host);
    window.addEventListener("load", build);
    void document.fonts?.ready.then(build);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(safety);
      ro.disconnect();
      window.removeEventListener("load", build);
      window.removeEventListener("le43:preloaded", start);
    };
  }, [headRatio]);

  return (
    <svg ref={svgRef} className={s.trail} aria-hidden="true" preserveAspectRatio="none">
      <path data-tube className={s.aura} />
      <path data-tube className={s.halo} />
      <path data-tube className={s.glow} />
      <path data-tube className={s.tube} />
      <path data-tube className={s.core} />
      <g data-head className={s.head}>
        <circle r="18" className={s.headHalo} />
        <circle r="5" className={s.headCore} />
      </g>
    </svg>
  );
}
