"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { lockScroll, unlockScroll } from "@/lib/smooth-scroll-store";
import s from "./Preloader.module.css";

const KEY = "le43-preloaded";
/** Si la vidéo n'a pas démarré après ce délai (mode économie d'énergie, réseau lent), on affiche le logo fixe. */
const START_TIMEOUT = 2200;
const STILL_DURATION = 1300;
/** La vidéo (3,6 s) est jouée en accéléré pour ne pas faire attendre. */
const PLAYBACK_RATE = 1.5;

/**
 * Préchargeur : la vidéo officielle (la couronne tombe sur le 43 et s'allume),
 * puis un rideau dévoile le site. Une seule fois par session, et seulement
 * quand on arrive par la page d'accueil (jamais sur la carte, le paiement…).
 * Repli : logo fixe qui s'allume si la vidéo ne peut pas être lue.
 */
export function Preloader() {
  const [state, setState] = useState<"show" | "leaving" | "done">("show");
  const [mode, setMode] = useState<"video" | "still">(site.media.preloadVideo ? "video" : "still");
  const [progress, setProgress] = useState(0);
  const finished = useRef(false);
  const video = useRef<HTMLVideoElement>(null);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setState("leaving");
    window.dispatchEvent(new Event("le43:preloaded"));
    // On rend le scroll dès le début du rideau (inutile d'attendre la fin de l'animation)
    window.setTimeout(unlockScroll, 250);
    window.setTimeout(() => setState("done"), 760);
  }, []);

  // Verrouillage du scroll + filet de sécurité
  useEffect(() => {
    if (document.documentElement.dataset.preloaded) {
      setState("done");
      return;
    }
    lockScroll();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setMode("still");
    const safety = window.setTimeout(finish, 6000);
    return () => window.clearTimeout(safety);
  }, [finish]);

  // Lecture de la vidéo, repli sur le logo fixe si elle ne démarre pas
  useEffect(() => {
    if (state !== "show" || mode !== "video") return;
    const v = video.current;
    if (!v) return;
    let started = false;
    const onPlaying = () => (started = true);
    v.addEventListener("playing", onPlaying);
    v.playbackRate = PLAYBACK_RATE;
    v.play().catch(() => setMode("still"));
    const t = window.setTimeout(() => {
      if (!started) setMode("still");
    }, START_TIMEOUT);
    return () => {
      window.clearTimeout(t);
      v.removeEventListener("playing", onPlaying);
    };
  }, [mode, state]);

  // Logo fixe : on laisse l'allumage se jouer puis on sort
  useEffect(() => {
    if (state !== "show" || mode !== "still") return;
    const t = window.setTimeout(finish, STILL_DURATION);
    return () => window.clearTimeout(t);
  }, [mode, state, finish]);

  if (state === "done") return null;
  const media = site.media.preloadVideo;

  return (
    <div className={`preloader ${s.root} ${state === "leaving" ? s.leaving : ""}`} role="status" aria-label="Chargement du site">
      <div className={s.stage} aria-hidden="true">
        {media && mode === "video" ? (
          <video
            ref={video}
            className={s.video}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            onTimeUpdate={(e) => {
              const el = e.currentTarget;
              if (el.duration) setProgress(el.currentTime / el.duration);
            }}
            onEnded={() => window.setTimeout(finish, 120)}
            onError={() => setMode("still")}
          >
            <source src={media.webm} type="video/webm" />
            <source src={media.mp4} type="video/mp4" />
          </video>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={s.still} src={site.media.logoLarge} alt="" width={800} height={691} />
        )}
      </div>
      <div className={s.bar}>
        <i style={{ transform: `scaleX(${mode === "still" ? 1 : progress})` }} />
      </div>
      <button type="button" className={s.skip} onClick={finish}>
        Passer
      </button>
    </div>
  );
}
