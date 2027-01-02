import { isWithout } from "@/lib/pricing";
import s from "./dashboard.module.css";

/** Options d'un article : ce qu'il faut enlever ressort en rouge, sur sa propre ligne. */
export function LineOptions({ options }: { options: string[] }) {
  const without = options.filter(isWithout);
  const rest = options.filter((x) => !isWithout(x));
  return (
    <>
      {rest.length > 0 && <small>{rest.join(" · ")}</small>}
      {without.length > 0 && <small className={s.without}>{without.join(" · ")}</small>}
    </>
  );
}
