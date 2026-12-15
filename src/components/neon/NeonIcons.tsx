import type { SVGProps } from "react";
import type { Illustration } from "@/content/menu";

/**
 * Pictos néon « dessinés au trait ». Chaque tracé utilise pathLength=1 pour
 * pouvoir être animé (stroke-dashoffset 1 → 0) avec la classe .neon-draw.
 */

type IconProps = SVGProps<SVGSVGElement> & { tone?: 1 | 2 | 3 };

function toneVar(tone: 1 | 2 | 3 = 1) {
  return `var(--neon-${tone})`;
}

/**
 * Couronne officielle du logo (tracé relevé sur le fichier du logo) :
 * contour à 4 boules + double bandeau, inclinée comme sur le « 43 ».
 */
export function CrownPath({ className }: { className?: string }) {
  return (
    <g className={className}>
      <path
        pathLength={1}
        d="M616 412 L645.3 308.6 A40 40 0 1 1 684.2 311.1 C676 345 690 376 730 376 C772 376 796 345 797 307.2 A43 43 0 1 1 838.5 323.4 C818 330 812 422 866 422 C905 422 927 400 927.1 374.5 A40 40 0 1 1 955.7 394.5 C930 410 918 492 960 492 C985 492 1000 490 1003 476 A37 37 0 1 1 1021.5 508 L956 574 Q774 411 616 412 Z"
      />
      <path pathLength={1} d="M607 446 Q789.5 455 934 597" />
    </g>
  );
}

/** Couronne néon (élément central de la DA, reprise du logo). Orange néon par défaut. */
export function NeonCrown({ tone, className, ...rest }: IconProps) {
  const c = tone ? toneVar(tone) : "var(--crown)";
  return (
    <svg viewBox="586 214 510 400" fill="none" className={`neon-crown ${className ?? ""}`} aria-hidden="true" {...rest}>
      <g stroke={c} strokeLinecap="round" strokeLinejoin="round">
        <g strokeWidth={30} opacity={0.2}>
          <CrownPath className="neon-draw" />
        </g>
        <g strokeWidth={14} opacity={0.6}>
          <CrownPath className="neon-draw" />
        </g>
        <g strokeWidth={6.5} stroke={`color-mix(in srgb, ${c} 62%, #fff4c8)`}>
          <CrownPath className="neon-draw" />
        </g>
      </g>
    </svg>
  );
}

const ICON_PATHS: Record<Illustration, React.ReactNode> = {
  burger: (
    <>
      <path pathLength={1} d="M14 44 Q14 16 50 15 Q86 16 86 44 Z" />
      <path pathLength={1} d="M10 54 Q20 49 30 54 T50 54 T70 54 T90 54" />
      <path pathLength={1} d="M14 62 H86 Q90 62 90 66 Q90 70 86 70 H14 Q10 70 10 66 Q10 62 14 62 Z" />
      <path pathLength={1} d="M18 70 L26 78 L34 70 L44 79 L54 70" />
      <path pathLength={1} d="M14 80 H86 Q86 92 74 92 H26 Q14 92 14 80 Z" />
      <path pathLength={1} d="M34 28 l3 -2 M50 24 l3 1 M64 29 l3 2 M42 35 l2 -2 M58 36 l3 0" />
    </>
  ),
  pizza: (
    <>
      <path pathLength={1} d="M50 92 L12 22 Q50 2 88 22 Z" />
      <path pathLength={1} d="M18 33 Q50 18 82 33" />
      <circle pathLength={1} cx="44" cy="42" r="6" />
      <circle pathLength={1} cx="60" cy="56" r="5" />
      <circle pathLength={1} cx="46" cy="68" r="4" />
      <path pathLength={1} d="M64 38 l4 3 M36 56 l3 4" />
    </>
  ),
  panuozzo: (
    <>
      <path pathLength={1} d="M8 52 Q8 30 30 28 H72 Q92 30 92 52 Z" />
      <path pathLength={1} d="M8 60 Q20 55 30 60 T50 60 T70 60 T92 60" />
      <path pathLength={1} d="M10 68 H90 Q92 80 78 80 H22 Q8 80 10 68 Z" />
      <path pathLength={1} d="M26 38 l6 -3 M46 36 l6 -2 M66 38 l6 1" />
    </>
  ),
  salad: (
    <>
      <path pathLength={1} d="M10 50 H90 Q88 86 50 88 Q12 86 10 50 Z" />
      <path pathLength={1} d="M22 50 Q20 30 36 28 Q40 42 34 50" />
      <path pathLength={1} d="M40 50 Q42 22 58 20 Q62 38 52 50" />
      <path pathLength={1} d="M60 50 Q66 32 80 34 Q80 46 72 50" />
      <path pathLength={1} d="M18 60 Q50 68 82 60" />
      <path pathLength={1} d="M44 50 L58 40 M50 50 L66 46" />
    </>
  ),
  dessert: (
    <>
      <path pathLength={1} d="M22 46 H78 L70 90 H30 Z" />
      <path pathLength={1} d="M18 46 Q18 30 34 30 Q38 18 50 18 Q62 18 66 30 Q82 30 82 46 Z" />
      <path pathLength={1} d="M50 18 Q52 8 60 6" />
      <circle pathLength={1} cx="61" cy="8" r="3" />
      <path pathLength={1} d="M34 62 H66 M38 76 H62" />
    </>
  ),
  drink: (
    <>
      <path pathLength={1} d="M26 30 H74 L68 92 H32 Z" />
      <path pathLength={1} d="M22 22 H78 V30 H22 Z" />
      <path pathLength={1} d="M54 22 L62 4 H74" />
      <path pathLength={1} d="M30 52 Q50 46 70 52" />
    </>
  ),
  fries: (
    <>
      <path pathLength={1} d="M22 46 L30 92 H70 L78 46 Q50 58 22 46 Z" />
      <path pathLength={1} d="M30 50 L26 14 M40 54 L38 8 M50 56 L52 12 M60 54 L64 6 M70 50 L76 16" />
      <path pathLength={1} d="M40 72 Q50 80 60 72" />
    </>
  ),
};

/** Picto néon d'un type de produit (placeholder tant qu'il n'y a pas de photo). */
export function NeonFood({ kind, tone = 1, className, ...rest }: IconProps & { kind: Illustration }) {
  const c = toneVar(tone);
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true" {...rest}>
      <g stroke={c} strokeLinecap="round" strokeLinejoin="round">
        <g strokeWidth={9} opacity={0.16}>{ICON_PATHS[kind]}</g>
        <g strokeWidth={4.5} opacity={0.45}>{ICON_PATHS[kind]}</g>
        <g strokeWidth={2} stroke={`color-mix(in srgb, ${c} 30%, white)`} className="neon-draw-group">
          {ICON_PATHS[kind]}
        </g>
      </g>
    </svg>
  );
}

export function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={className} aria-label={`${value} sur 5`} role="img" style={{ display: "inline-flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path
            d="M10 1.5l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L10 14.8 4.6 17.7l1.2-5.9L1.4 7.7l6-.7z"
            fill={i <= Math.round(value) ? "var(--google-star)" : "rgb(255 255 255 / 0.18)"}
          />
        </svg>
      ))}
    </span>
  );
}
