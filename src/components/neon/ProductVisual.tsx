import Image from "next/image";
import type { Illustration } from "@/content/menu";
import { NeonFood } from "./NeonIcons";
import s from "./ProductVisual.module.css";

/** Photo du produit si disponible (détourée : montrée en entier), sinon pictogramme néon. */
export function ProductVisual({
  image,
  cutout,
  illustration,
  alt,
  tone = 1,
  sizes = "(max-width: 700px) 100vw, 360px",
  className,
}: {
  image?: string;
  cutout?: boolean;
  illustration: Illustration;
  alt: string;
  tone?: 1 | 2 | 3;
  sizes?: string;
  className?: string;
}) {
  return (
    <div className={`${s.visual} ${className ?? ""}`} data-tone={tone}>
      {image ? (
        <Image src={image} alt={alt} fill sizes={sizes} className={`${s.img} ${cutout ? s.cut : ""}`} />
      ) : (
        <>
          <div className={s.grid} aria-hidden="true" />
          <NeonFood kind={illustration} tone={tone} className={s.icon} />
        </>
      )}
    </div>
  );
}
