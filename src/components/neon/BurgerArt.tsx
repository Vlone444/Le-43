/**
 * Smash burger illustré en SVG — placeholder du héros tant que la photo
 * détourée (site.media.heroBurger) n'est pas fournie.
 */
export function BurgerArt({ className, idPrefix = "hb" }: { className?: string; idPrefix?: string }) {
  const id = (s: string) => `${idPrefix}-${s}`;
  const seeds = [
    [128, 98, -20], [160, 82, 10], [196, 74, -5], [232, 80, 18], [266, 94, -12],
    [292, 116, 25], [104, 124, -30], [146, 112, 5], [186, 102, -15], [222, 106, 12],
    [258, 120, -8], [172, 132, 20], [212, 136, -22], [120, 146, 10], [282, 142, -18],
  ] as const;
  return (
    <svg viewBox="0 0 400 330" className={className} role="img" aria-label="Smash burger du 43">
      <defs>
        <radialGradient id={id("bun")} cx="38%" cy="22%" r="85%">
          <stop offset="0%" stopColor="#ffd08a" />
          <stop offset="28%" stopColor="#f0a24e" />
          <stop offset="70%" stopColor="#c96a26" />
          <stop offset="100%" stopColor="#8e4316" />
        </radialGradient>
        <linearGradient id={id("bunb")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e9a356" />
          <stop offset="100%" stopColor="#a0521b" />
        </linearGradient>
        <linearGradient id={id("patty")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7a3a1c" />
          <stop offset="45%" stopColor="#4a210f" />
          <stop offset="100%" stopColor="#241008" />
        </linearGradient>
        <linearGradient id={id("cheese")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd84a" />
          <stop offset="100%" stopColor="#f39a0b" />
        </linearGradient>
        <filter id={id("blur")} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={id("soft")} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>

      {/* Ombre */}
      <ellipse cx="200" cy="312" rx="165" ry="13" fill="#000" opacity="0.55" filter={`url(#${id("blur")})`} />

      {/* Pain du bas */}
      <path d="M62 262 Q62 302 110 304 L290 304 Q338 302 338 262 Q338 254 328 254 L72 254 Q62 254 62 262 Z" fill={`url(#${id("bunb")})`} />
      <path d="M80 270 Q200 280 320 270" stroke="#fff" strokeOpacity="0.12" strokeWidth="5" strokeLinecap="round" fill="none" />

      {/* Steak 2 */}
      <path d="M48 232 Q48 216 70 216 L330 216 Q352 216 352 232 L352 242 Q352 262 328 262 L72 262 Q48 262 48 242 Z" fill={`url(#${id("patty")})`} />
      <path d="M56 226 Q80 220 104 228 T150 224 T200 228 T250 224 T300 228 T346 226" stroke="#a65a2c" strokeWidth="3" fill="none" opacity="0.7" />
      {[70, 108, 150, 186, 230, 268, 310, 330].map((x, i) => (
        <ellipse key={x} cx={x} cy={240 + (i % 2) * 8} rx="6" ry="2.4" fill="#8c4a25" opacity="0.55" />
      ))}

      {/* Cheddar 2 */}
      <path
        d="M42 210 L358 210 L354 222 L332 224 L324 248 L314 225 L266 227 L254 254 L242 227 L172 227 L162 246 L152 227 L98 225 L88 251 L78 225 L48 222 Z"
        fill={`url(#${id("cheese")})`}
        stroke="#f6a70f"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Pickles & oignons */}
      <ellipse cx="118" cy="206" rx="24" ry="6" fill="#7f9b2d" />
      <ellipse cx="206" cy="208" rx="26" ry="6" fill="#6f8c26" />
      <ellipse cx="292" cy="206" rx="22" ry="6" fill="#7f9b2d" />
      <path d="M150 204 Q170 196 190 204 M236 202 Q254 196 272 203" stroke="#f3e2ff" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.85" />

      {/* Steak 1 */}
      <path d="M52 186 Q52 170 72 170 L328 170 Q348 170 348 186 L348 196 Q348 214 326 214 L74 214 Q52 214 52 196 Z" fill={`url(#${id("patty")})`} />
      <path d="M60 180 Q84 174 108 182 T154 178 T204 182 T254 178 T304 182 T342 180" stroke="#a65a2c" strokeWidth="3" fill="none" opacity="0.7" />
      {[84, 122, 170, 214, 252, 296].map((x, i) => (
        <ellipse key={x} cx={x} cy={194 + (i % 2) * 7} rx="6" ry="2.4" fill="#8c4a25" opacity="0.55" />
      ))}

      {/* Cheddar 1 */}
      <path
        d="M46 164 L354 164 L350 176 L318 178 L308 204 L298 179 L220 181 L208 210 L196 181 L130 180 L120 200 L110 179 L52 176 Z"
        fill={`url(#${id("cheese")})`}
        stroke="#f6a70f"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Sauce Le 43 */}
      <path d="M70 168 Q120 176 160 168 Q200 160 240 170 Q290 178 332 168" stroke="#ff8a3d" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.9" />

      {/* Pain du haut */}
      <path d="M46 158 Q42 62 200 52 Q358 62 354 158 Q354 170 338 170 L62 170 Q46 170 46 158 Z" fill={`url(#${id("bun")})`} />
      <ellipse cx="150" cy="86" rx="70" ry="22" fill="#fff" opacity="0.16" transform="rotate(-12 150 86)" filter={`url(#${id("soft")})`} />
      {seeds.map(([x, y, r]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="5.5" ry="2.6" fill="#fff3dc" opacity="0.95" transform={`rotate(${r} ${x} ${y})`} />
      ))}

      {/* Liseré néon (reflet) */}
      <path
        d="M322 82 Q356 112 352 158"
        stroke="var(--neon-1)"
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
        filter={`url(#${id("blur")})`}
      />
      <path d="M322 82 Q356 112 352 158" stroke="var(--neon-1)" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.9" />
      <path d="M58 250 Q52 228 52 200" stroke="var(--neon-2)" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.35" filter={`url(#${id("blur")})`} />
    </svg>
  );
}
