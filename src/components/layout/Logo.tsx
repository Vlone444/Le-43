import { site } from "@/content/site";
import s from "./Logo.module.css";

/** Logo officiel du 43 : le « 43 » blanc et sa couronne néon. */
export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const src = size === "lg" ? site.media.logoLarge : site.media.logo;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="Le 43" width={size === "lg" ? 800 : 360} height={size === "lg" ? 691 : 311} className={`${s.img} ${s[size]}`} />;
}
