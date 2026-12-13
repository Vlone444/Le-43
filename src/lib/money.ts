const fmt = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

/** 1250 → "12,50 €" */
export function eur(cents: number) {
  return fmt.format(cents / 100);
}
