import { site } from "@/content/site";
import { NeonCrown } from "@/components/neon/NeonIcons";
import s from "./Logo.module.css";

/** Logo du 43. Remplacé automatiquement par le fichier officiel si site.media.logo est renseigné. */
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  if (site.media.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={site.media.logo} alt="Le 43" className={`${s.img} ${s[size]}`} />;
  }
  return (
    <span className={`${s.logo} ${s[size]}`} aria-label="Le 43">
      <span className={s.le}>LE</span>
      <span className={s.num}>
        <NeonCrown className={s.crown} tone={2} />
        43
      </span>
    </span>
  );
}
