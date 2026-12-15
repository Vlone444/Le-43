import { site } from "@/content/site";
import s from "./LegalPage.module.css";

/** Le bandeau « en cours de mise à jour » disparaît dès que les infos légales sont remplies dans site.ts. */
const complete = Boolean(site.legal.siret && site.legal.director && site.phone && site.email);

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className={`container ${s.page}`}>
      <p className="eyebrow">Informations légales</p>
      <h1 className={s.title}>{title}</h1>
      {!complete && <p className={s.draft}>Certaines informations (SIRET, contact…) sont en cours de mise à jour.</p>}
      <div className={s.body}>{children}</div>
    </article>
  );
}
