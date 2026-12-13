"use client";

import { useEffect, useRef } from "react";
import { getLenis } from "@/lib/smooth-scroll-store";
import s from "./MarqueeRow.module.css";

/**
 * Rangée qui défile en boucle, qu'on peut attraper et « lancer » à gauche ou à
 * droite : la vitesse du lancer est conservée puis amortie (effet momentum),
 * avant de revenir à la vitesse de croisière. Le scroll de la page accélère
 * aussi légèrement le défilement.
 */
export function MarqueeRow({
  children,
  direction = 1,
  speed = 38,
  className,
  label,
}: {
  children: React.ReactNode;
  /** 1 = vers la droite, -1 = vers la gauche */
  direction?: 1 | -1;
  /** px / seconde */
  speed?: number;
  className?: string;
  label: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const vp = viewport.current;
    const tr = track.current;
    const set = setRef.current;
    if (!vp || !tr || !set) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let setW = set.offsetWidth;
    let x = -setW * Math.random();
    let extra = 0; // vitesse ajoutée par un lancer (px/s)
    let dragging = false;
    let lastX = 0;
    let lastT = 0;
    let dragV = 0;
    let visible = true;
    let prev = performance.now();
    let raf = 0;

    const wrap = () => {
      if (setW <= 0) return;
      x = (((x % setW) + setW) % setW) - setW;
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (!dragging && visible) {
        const scrollBoost = Math.min(6, Math.abs(getLenis()?.velocity ?? 0) * 0.35);
        const base = reduce ? 0 : direction * speed * (1 + scrollBoost);
        x += (base + extra) * dt;
        extra *= Math.pow(0.04, dt); // amortissement
        if (Math.abs(extra) < 1) extra = 0;
      }
      wrap();
      tr.style.transform = `translate3d(${x}px,0,0)`;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true;
      lastX = e.clientX;
      lastT = performance.now();
      dragV = 0;
      extra = 0;
      vp.setPointerCapture(e.pointerId);
      vp.classList.add(s.grabbing);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dtt = Math.max(1, now - lastT) / 1000;
      x += dx;
      dragV = dragV * 0.7 + (dx / dtt) * 0.3;
      lastX = e.clientX;
      lastT = now;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      vp.classList.remove(s.grabbing);
      try {
        vp.releasePointerCapture(e.pointerId);
      } catch {}
      // Si le geste s'est arrêté avant de relâcher, pas d'élan
      if (performance.now() - lastT > 120) dragV = 0;
      extra = Math.max(-4000, Math.min(4000, dragV)) - direction * speed;
    };

    vp.addEventListener("pointerdown", onDown);
    vp.addEventListener("pointermove", onMove);
    vp.addEventListener("pointerup", onUp);
    vp.addEventListener("pointercancel", onUp);

    const ro = new ResizeObserver(() => {
      setW = set.offsetWidth;
    });
    ro.observe(set);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(vp);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      vp.removeEventListener("pointerdown", onDown);
      vp.removeEventListener("pointermove", onMove);
      vp.removeEventListener("pointerup", onUp);
      vp.removeEventListener("pointercancel", onUp);
    };
  }, [direction, speed]);

  return (
    <div ref={viewport} className={`${s.viewport} ${className ?? ""}`} role="region" aria-label={label}>
      <div ref={track} className={s.track}>
        <div ref={setRef} className={s.set}>
          {children}
        </div>
        <div className={s.set} aria-hidden="true">
          {children}
        </div>
        <div className={s.set} aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
