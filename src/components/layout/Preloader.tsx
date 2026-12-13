"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NeonCrown } from "@/components/neon/NeonIcons";
import { site } from "@/content/site";
import { lockScroll, unlockScroll } from "@/lib/smooth-scroll-store";
import s from "./Preloader.module.css";

const KEY = "le43-preloaded";
const MIN_DURATION = 2300;

/**
 * Préchargeur : la couronne néon se dessine puis « LE 43 » s'allume.
 * Si `site.media.preloadVideo` est renseigné, la vidéo de preload est jouée à la place.
 * Affiché une seule fois par session.
 */
export function Preloader() {
  const [state, setState] = useState<"show" | "leaving" | "done">("show");
  const [progress, setProgress] = useState(0);
  const finished = useRef(false);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setProgress(100);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setState("leaving");
    window.dispatchEvent(new Event("le43:preloaded"));
    window.setTimeout(() => {
      setState("done");
      unlockScroll();
    }, 1000);
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.preloaded) {
      setState("done");
      return;
    }
    lockScroll();
    const start = performance.now();
    let loaded = document.readyState === "complete";
    const onLoad = () => (loaded = true);
    window.addEventListener("load", onLoad);

    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / MIN_DURATION);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * (loaded ? 100 : 90)));
      if (t >= 1 && loaded && !site.media.preloadVideo) finish();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const safety = window.setTimeout(finish, 6500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(safety);
      window.removeEventListener("load", onLoad);
    };
  }, [finish]);

  if (state === "done") return null;

  return (
    <div className={`preloader ${s.root} ${state === "leaving" ? s.leaving : ""}`} role="status" aria-label="Chargement du site">
      {site.media.preloadVideo ? (
        <video className={s.video} src={site.media.preloadVideo} autoPlay muted playsInline onEnded={finish} />
      ) : (
        <div className={s.inner} aria-hidden="true">
          <div className="draw-now">
            <NeonCrown className={`${s.crown}`} tone={2} />
          </div>
          <div className={s.word}>
            LE <span>43</span>
          </div>
          <div className={s.bar}>
            <i style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          <div className={s.count}>{String(progress).padStart(3, "0")}</div>
        </div>
      )}
      <button type="button" className={s.skip} onClick={finish}>
        Passer
      </button>
    </div>
  );
}
