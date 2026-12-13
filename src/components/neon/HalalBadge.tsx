/** Sceau « 100 % halal » (fichier : public/brand/halal-100.webp, fond transparent). */
export function HalalBadge({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src="/brand/halal-100.webp" alt="100 % halal" width={320} height={321} loading="lazy" decoding="async" />
  );
}
