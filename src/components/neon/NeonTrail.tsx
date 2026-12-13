"use client";

import { useEffect, useRef } from "react";
import s from "./NeonTrail.module.css";

/**
 * Trait néon qui se dessine au fil du scroll et serpente entre les sections.
 *
 * Usage : placer <NeonTrail /> comme premier enfant d'un conteneur en
 * position:relative, et marquer les points de passage avec
 * data-trail="left" | "right" | "center" (+ data-trail-offset optionnel, en px).
 * La pointe du trait suit environ 65 % de la hauteur de l'écran.
 */
export function NeonTrail({ headRatio = 0.65 }: { headRatio?: number }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const host = svg?.parentElement;
    if (!svg || !host) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tubes = Array.from(svg.querySelectorAll<SVGPathElement>("[data-tube]"));
    const heads = Array.from(svg.querySelectorAll<SVGGElement>("[data-head]"));

    type Track = { len: number; samples: { l: number; x: number; y: number }[] };
    let tracks: Track[] = [];
    let hostTop = 0;
    let lastKey = "";

    const build = () => {
      const w = host.clientWidth;
      const h = host.offsetHeight;
      const rect = host.getBoundingClientRect();
      hostTop = rect.top + window.scrollY;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.style.height = `${h}px`;

      const margin = Math.max(18, Math.min(70, w * 0.045));
      const anchors = Array.from(host.querySelectorAll<HTMLElement>("[data-trail]"))
        .map((el) => {
          const r = el.getBoundingClientRect();
          const side = el.dataset.trail;
          const off = Number(el.dataset.trailOffset || 0);
          const x = side === "left" ? margin : side === "right" ? w - margin : w / 2;
          return { x, y: r.top + window.scrollY - hostTop + off };
        })
        .sort((a, b) => a.y - b.y);
      if (anchors.length < 2) return;

      // Deux tubes parallèles (couleur 1 et couleur 2)
      const makeD = (dx: number, dy: number) => {
        const pts = anchors.map((p) => ({ x: p.x + (p.x < w / 2 ? dx : p.x > w / 2 ? -dx : dx), y: p.y + dy }));
        let d = `M ${pts[0].x} ${pts[0].y}`;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1];
          const b = pts[i];
          const k = (b.y - a.y) * 0.55;
          d += ` C ${a.x} ${a.y + k}, ${b.x} ${b.y - k}, ${b.x} ${b.y}`;
        }
        return d;
      };
      const dA = makeD(0, 0);
      const dB = makeD(14, 22);
      tracks = [dA, dB].map((d, idx) => {
        const group = tubes.filter((t) => t.dataset.tube === String(idx));
        group.forEach((p) => p.setAttribute("d", d));
        const ref = group[0];
        const len = ref.getTotalLength();
        const n = Math.max(200, Math.round(len / 12));
        const samples = Array.from({ length: n + 1 }, (_, i) => {
          const l = (len * i) / n;
          const p = ref.getPointAtLength(l);
          return { l, x: p.x, y: p.y };
        });
        group.forEach((p) => {
          p.style.strokeDasharray = `${len} ${len}`;
        });
        return { len, samples };
      });
      lastKey = "";
      update();
    };

    /** Longueur de tracé correspondant à une ordonnée donnée (y croissant le long du tracé). */
    const lengthAtY = (t: Track, y: number) => {
      const sm = t.samples;
      if (y <= sm[0].y) return { l: 0, p: sm[0] };
      if (y >= sm[sm.length - 1].y) return { l: t.len, p: sm[sm.length - 1] };
      let lo = 0;
      let hi = sm.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (sm[mid].y < y) lo = mid;
        else hi = mid;
      }
      const a = sm[lo];
      const b = sm[hi];
      const f = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
      return { l: a.l + (b.l - a.l) * f, p: { l: 0, x: a.x + (b.x - a.x) * f, y } };
    };

    const update = () => {
      if (!tracks.length) return;
      const target = reduce ? Number.POSITIVE_INFINITY : window.scrollY + window.innerHeight * headRatio - hostTop;
      const key = `${Math.round(target)}`;
      if (key === lastKey) return;
      lastKey = key;
      tracks.forEach((t, idx) => {
        const lag = idx === 1 ? 90 : 0;
        const { l, p } = lengthAtY(t, target - lag);
        tubes.filter((x) => x.dataset.tube === String(idx)).forEach((path) => (path.style.strokeDashoffset = `${t.len - l}`));
        const head = heads[idx];
        if (head) {
          head.setAttribute("transform", `translate(${p.x} ${p.y})`);
          head.style.opacity = l > 2 && l < t.len - 2 ? "1" : "0";
        }
      });
    };

    let raf = 0;
    const loop = () => {
      update();
      raf = requestAnimationFrame(loop);
    };

    build();
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => build());
    ro.observe(host);
    window.addEventListener("load", build);
    const fontsReady = document.fonts?.ready.then(build);
    void fontsReady;

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("load", build);
    };
  }, [headRatio]);

  return (
    <svg ref={svgRef} className={s.trail} aria-hidden="true" preserveAspectRatio="none">
      {[0, 1].map((i) => (
        <g key={i} className={i === 0 ? s.c1 : s.c2}>
          <path data-tube={i} className={s.halo} />
          <path data-tube={i} className={s.glow} />
          <path data-tube={i} className={s.core} />
          <g data-head={i} className={s.head}>
            <circle r="16" className={s.headHalo} />
            <circle r="4" className={s.headCore} />
          </g>
        </g>
      ))}
    </svg>
  );
}
