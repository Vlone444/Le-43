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

      // Courbes de Bézier cubiques : on les garde pour échantillonner le tracé en JS
      // (getPointAtLength sur un tracé de toute la page coûte des secondes sur mobile).
      type Pt = { x: number; y: number };
      const segs: [Pt, Pt, Pt, Pt][] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        if (a.loop) {
          // boucle en goutte : départ en bas dans le sens du trajet, retour par l'autre côté
          const r = a.loop;
          segs.push([a, { x: a.x + 2.4 * r * a.dir, y: a.y + 1.6 * r }, { x: a.x - 2.4 * r * a.dir, y: a.y + 1.6 * r }, a]);
        }
        const b = pts[i + 1];
        if (!b) break;
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const k = Math.max(40, Math.min(dist * 0.5, Math.abs(b.y - a.y) * 0.6 + 40));
        segs.push([a, { x: a.x + a.tout.x * k, y: a.y + a.tout.y * k }, { x: b.x - b.tin.x * k, y: b.y - b.tin.y * k }, b]);
      }
      const f = (v: number) => Math.round(v * 10) / 10;
      const d = `M ${f(pts[0].x)} ${f(pts[0].y)}` + segs.map(([, c1, c2, e]) => ` C ${f(c1.x)} ${f(c1.y)}, ${f(c2.x)} ${f(c2.y)}, ${f(e.x)} ${f(e.y)}`).join("");

      // Polyligne fine le long des courbes, avec la longueur cumulée
      const poly: { l: number; x: number; y: number }[] = [{ l: 0, x: pts[0].x, y: pts[0].y }];
      for (const [p0, p1, p2, p3] of segs) {
        const rough = Math.hypot(p1.x - p0.x, p1.y - p0.y) + Math.hypot(p2.x - p1.x, p2.y - p1.y) + Math.hypot(p3.x - p2.x, p3.y - p2.y);
        const n = Math.max(8, Math.ceil(rough / 3));
        for (let j = 1; j <= n; j++) {
          const t = j / n;
          const u = 1 - t;
          const x = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
          const y = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
          const prev = poly[poly.length - 1];
          poly.push({ l: prev.l + Math.hypot(x - prev.x, y - prev.y), x, y });
        }
      }
      len = poly[poly.length - 1].l;
      tubes.forEach((p) => {
        p.setAttribute("d", d);
        // les longueurs de tirets sont exprimées dans notre unité de longueur
        p.setAttribute("pathLength", String(len));
      });
      const n = Math.max(240, Math.round(len / 8));
      step = len / n;
      let reach = -Infinity;
      let j = 0;
      samples = Array.from({ length: n + 1 }, (_, i) => {
        const l = step * i;
        while (j < poly.length - 2 && poly[j + 1].l < l) j++;
        const a = poly[j];
        const b = poly[j + 1] ?? a;
        const k = b.l > a.l ? Math.min(1, Math.max(0, (l - a.l) / (b.l - a.l))) : 0;
        const x = a.x + (b.x - a.x) * k;
        const y = a.y + (b.y - a.y) * k;
        reach = Math.max(reach, y); // ordonnée maximale atteinte jusque-là (croissante)
        return { l, x, y, reach };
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
    const safety = window.setTimeout(start, 5500);

    // Reconstructions regroupées : une seule par image, même si plusieurs causes arrivent ensemble
    let pending = 0;
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(() => {
        pending = 0;
        build();
      });
    };
    build();
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(schedule);
    ro.observe(host);
    window.addEventListener("load", schedule);
    void document.fonts?.ready.then(schedule);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      window.clearTimeout(safety);
      ro.disconnect();
      window.removeEventListener("load", schedule);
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
