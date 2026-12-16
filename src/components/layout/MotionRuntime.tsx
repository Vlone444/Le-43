"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setLenis, unlockScroll } from "@/lib/smooth-scroll-store";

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
    // Intro vidéo en cours (voir Preloader) : le scroll reprend dès qu'elle se termine
    const onIntroEnd = () => unlockScroll();
    if (document.documentElement.classList.contains("scroll-locked")) {
      lenis.stop();
      window.addEventListener("le43:preloaded", onIntroEnd, { once: true });
    }

    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      window.removeEventListener("le43:preloaded", onIntroEnd);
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
    // Nouveaux éléments ajoutés dynamiquement (menus, modales…) : un seul passage par image
    let pending = 0;
    const mo = new MutationObserver(() => {
      if (!pending) pending = requestAnimationFrame(() => {
        pending = 0;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(pending);
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  // Animations en boucle (néons qui grésillent, bandeaux…) en pause quand leur bloc est hors de l'écran
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.removeAttribute("data-offscreen");
          else e.target.setAttribute("data-offscreen", "");
        }
      },
      { rootMargin: "120px 0px" },
    );
    document.querySelectorAll("main section, footer, [data-anim-zone]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
