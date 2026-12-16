import { site } from "@/content/site";
import s from "./Preloader.module.css";

/** Durée maximale de la vidéo à l'écran (elle dure 2,4 s). */
const MAX_PLAY = 2500;
/** Si la vidéo n'est pas prête à être lue en entier dans ce délai (réseau très lent), on passe l'intro. */
const MAX_WAIT = 1800;

/**
 * Script lancé pendant la lecture du HTML, sans attendre le JavaScript du site :
 * l'intro ne dépend donc pas du chargement de la page. Elle se joue à chaque
 * arrivée sur l'accueil, y compris après un rechargement (Ctrl+R).
 * La vidéo n'est lancée qu'une fois entièrement jouable : elle s'affiche en entier,
 * sans à-coups, puis le rideau se lève. Fin signalée par l'événement « le43:preloaded ».
 */
const script = (video: { webm: string; mp4: string }) => `(function(){
var d=document.documentElement,r=document.getElementById('le43-intro');if(!r)return;
if(d.dataset.preloaded||!d.dataset.js||matchMedia('(prefers-reduced-motion: reduce)').matches){d.dataset.preloaded='1';d.dataset.intro='done';return;}
var v=r.querySelector('video'),done=false,go=false,cap=0;
d.classList.add('scroll-locked');
function finish(){if(done)return;done=true;clearTimeout(wait);clearTimeout(cap);clearTimeout(safety);
d.dataset.intro='leaving';d.dataset.preloaded='1';d.classList.remove('scroll-locked');
window.dispatchEvent(new Event('le43:preloaded'));
setTimeout(function(){d.dataset.intro='done';try{v.pause();v.removeAttribute('src');v.load();}catch(e){}},800);}
var wait=setTimeout(finish,${MAX_WAIT}),safety=setTimeout(finish,5000);
function play(){if(done||go)return;go=true;var p=v.play();if(p&&p.catch)p.catch(finish);}
v.addEventListener('playing',function(){clearTimeout(wait);if(!cap)cap=setTimeout(finish,${MAX_PLAY});});
v.addEventListener('ended',function(){setTimeout(finish,80);});
v.addEventListener('error',finish);
v.addEventListener('canplaythrough',play);
r.querySelector('button').addEventListener('click',finish);
v.src=v.canPlayType('video/webm; codecs="vp9"')==='probably'?${JSON.stringify(video.webm)}:${JSON.stringify(video.mp4)};
v.load();
})();`;

/**
 * Intro vidéo de l'accueil (la couronne tombe sur le 43 et s'allume), puis un rideau dévoile le site.
 * Tout se passe hors de React (HTML + script en ligne) pour démarrer au plus tôt.
 */
export function Preloader() {
  const media = site.media.preloadVideo;
  if (!media) return null;
  const html =
    `<div class="${s.stage}"><video class="${s.video}" muted playsinline disablepictureinpicture preload="none" poster="${media.poster}" width="720" height="720"></video></div>` +
    `<button type="button" class="${s.skip}">Passer</button>` +
    `<script>${script(media)}</script>`;
  return (
    <div
      id="le43-intro"
      className={`preloader ${s.root}`}
      aria-hidden="true"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
