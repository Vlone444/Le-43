import s from "@/components/dashboard/dashboard.module.css";

export default function Loading() {
  return (
    <div className={s.narrow}>
      <h1 className={s.title}>Diagnostic</h1>
      <p className={s.sub} role="status">
        Vérification en cours…
      </p>
    </div>
  );
}
