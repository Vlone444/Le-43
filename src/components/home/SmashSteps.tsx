import Image from "next/image";
import { BurgerArt } from "@/components/neon/BurgerArt";
import { site } from "@/content/site";
import s from "./SmashSteps.module.css";

const STEPS = [
  { n: "01", t: "La boule", d: "La viande hachée est roulée en boule, prête à passer sur la plaque." },
  { n: "02", t: "Le smash", d: "Écrasée d'un coup sec sur la plaque brûlante : bords dentelés, croûte bien caramélisée." },
  { n: "03", t: "La fonte", d: "Le cheddar fond directement sur le steak encore grésillant." },
  { n: "04", t: "Le montage", d: "Pain, garnitures et sauce Le 43. On emballe, c'est prêt." },
];

/** Section « bleu électrique profond » : le smash en 4 temps (mise en page du template). */
export function SmashSteps() {
  return (
    <section className={s.section} aria-labelledby="smash-title">
      <div className={`container ${s.grid}`}>
        <div className={s.visual} data-reveal data-trail="left" data-trail-offset="60">
          {site.media.smashPhoto ? (
            <Image src={site.media.smashPhoto} alt="Steaks smashés sur la plaque" fill sizes="(max-width: 900px) 100vw, 520px" className={s.photo} />
          ) : (
            <div className={s.art} aria-hidden="true">
              <div className={s.plate} />
              <span className={s.steam} />
              <span className={`${s.steam} ${s.steam2}`} />
              <span className={`${s.steam} ${s.steam3}`} />
              <BurgerArt className={s.burger} idPrefix="smash" />
            </div>
          )}
          <span className={s.sticker}>Smash burger</span>
        </div>

        <div className={s.copy}>
          <p className="eyebrow" data-reveal>
            Le smash
          </p>
          <h2 id="smash-title" className={s.title} data-reveal>
            De la boule <br />
            au burger, <span className="script">en 4 temps.</span>
          </h2>
          <ol className={s.steps}>
            {STEPS.map((st, i) => (
              <li key={st.n} data-reveal style={{ ["--reveal-delay" as string]: `${i * 0.08}s` }}>
                <span className={s.n}>{st.n}</span>
                <div>
                  <h3>{st.t}</h3>
                  <p>{st.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
