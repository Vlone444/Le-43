import s from "./LegalPage.module.css";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className={`container ${s.page}`}>
      <p className="eyebrow">Informations légales</p>
      <h1 className={s.title}>{title}</h1>
      <p className={s.draft}>
        Modèle à compléter et à faire valider (raison sociale, SIRET, hébergeur…) avant la mise en ligne. Les passages entre crochets sont à
        remplacer.
      </p>
      <div className={s.body}>{children}</div>
    </article>
  );
}
