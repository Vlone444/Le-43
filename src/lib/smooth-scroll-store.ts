import type Lenis from "lenis";

/** Instance Lenis partagée (scroll à inertie), accessible hors React. */
let instance: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  instance = l;
}

export function getLenis() {
  return instance;
}

export function lockScroll() {
  instance?.stop();
  document.documentElement.classList.add("scroll-locked");
}

export function unlockScroll() {
  instance?.start();
  document.documentElement.classList.remove("scroll-locked");
}

export function scrollToTarget(target: string | HTMLElement, offset = -90) {
  if (instance) instance.scrollTo(target, { offset, duration: 1.2 });
  else {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior: "smooth" });
  }
}
