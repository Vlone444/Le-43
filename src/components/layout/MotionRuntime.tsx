"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setLenis } from "@/lib/smooth-scroll-store";

gsap.registerPlugin(ScrollTrigger);

/**
 * Moteur de mouvement global :
 *  - Lenis : scroll « à inertie » (effet momentum façon paywithpeppermint.com)
 *  - synchronisation avec GSAP ScrollTrigger
 *  - apparitions au scroll ([data-reveal]) et tracés néon ([data-draw])
 */
export function MotionRuntime() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const lenis = new Lenis({
      lerp: 0.085, // plus petit = plus de glisse
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
      anchors: { offset: -90 },
    });
    setLenis(lenis);
    if (document.documentElement.classList.contains("scroll-locked")) lenis.stop();

    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  // Remonter en haut à chaque changement de page
  useEffect(() => {
    window.scrollTo(0, 0);
    ScrollTrigger.refresh();
  }, [pathname]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 },
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not(.is-visible), [data-draw]:not(.is-visible)").forEach((el) => io.observe(el));
    scan();
    // Nouveaux éléments ajoutés dynamiquement (menus, modales…)
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
