/**
 * Calcul des prix — partagé entre le navigateur (affichage) et le serveur
 * (validation). Le serveur ne fait jamais confiance au prix envoyé par le client.
 */
import { productsById, type OptionGroup, type Product } from "@/content/menu";

/** groupId → liste des choiceId sélectionnés */
export type Selections = Record<string, string[]>;

export type CartItemInput = {
  productId: string;
  quantity: number;
  selections: Selections;
};

export type PricedLine = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  /** Libellés lisibles des options, ex. ["En menu : frites + boisson", "Coca-Cola 33cl"] */
  options: string[];
};

export class PricingError extends Error {}

export function isGroupVisible(group: OptionGroup, selections: Selections) {
  if (!group.visibleWhen) return true;
  const { group: other, choice } = group.visibleWhen;
  const wanted = Array.isArray(choice) ? choice : [choice];
  return (selections[other] ?? []).some((id) => wanted.includes(id));
}

/** Sélections par défaut : premier choix des groupes « single » obligatoires. */
export function defaultSelections(product: Product): Selections {
  const s: Selections = {};
  for (const g of product.optionGroups ?? []) {
    s[g.id] = g.type === "single" && g.required && !g.visibleWhen ? [g.choices[0].id] : [];
  }
  return s;
}

/** Retourne la liste des erreurs de sélection (vide = valide). */
export function validateSelections(product: Product, selections: Selections): string[] {
  const errors: string[] = [];
  const groups = product.optionGroups ?? [];
  for (const key of Object.keys(selections)) {
    if (!groups.some((g) => g.id === key)) errors.push(`Option inconnue : ${key}`);
  }
  for (const g of groups) {
    const picked = selections[g.id] ?? [];
    const visible = isGroupVisible(g, selections);
    if (!visible) continue;
    for (const id of picked) {
      if (!g.choices.some((c) => c.id === id)) errors.push(`Choix inconnu pour « ${g.label} »`);
    }
    if (new Set(picked).size !== picked.length) errors.push(`Choix en double pour « ${g.label} »`);
    if (g.type === "single" && picked.length > 1) errors.push(`Un seul choix pour « ${g.label} »`);
    if (g.required && picked.length === 0) errors.push(`Choisis : ${g.label}`);
    if (g.type === "multi" && g.max && picked.length > g.max) errors.push(`${g.max} choix maximum pour « ${g.label} »`);
  }
  return errors;
}

export function unitPrice(product: Product, selections: Selections) {
  let price = product.price;
  for (const g of product.optionGroups ?? []) {
    if (!isGroupVisible(g, selections)) continue;
    for (const id of selections[g.id] ?? []) {
      price += g.choices.find((c) => c.id === id)?.price ?? 0;
    }
  }
  return price;
}

/** « Sans oignons », « Sans sauce » : à faire ressortir en cuisine */
export const isWithout = (label: string) => label.startsWith("Sans ");

export function optionLabels(product: Product, selections: Selections) {
  const labels: string[] = [];
  for (const g of product.optionGroups ?? []) {
    if (!isGroupVisible(g, selections)) continue;
    for (const id of selections[g.id] ?? []) {
      const c = g.choices.find((x) => x.id === id);
      if (c) labels.push(c.label);
    }
  }
  return labels;
}

/** Nettoie les sélections : retire les groupes masqués. */
export function cleanSelections(product: Product, selections: Selections): Selections {
  const out: Selections = {};
  for (const g of product.optionGroups ?? []) {
    out[g.id] = isGroupVisible(g, selections) ? [...(selections[g.id] ?? [])] : [];
  }
  return out;
}

export const MAX_QTY_PER_LINE = 20;
export const MAX_LINES = 40;

/** Prix d'un panier complet. Lève PricingError si quelque chose est invalide. */
export function priceCart(items: CartItemInput[]): { lines: PricedLine[]; total: number } {
  if (!items.length) throw new PricingError("Le panier est vide.");
  if (items.length > MAX_LINES) throw new PricingError("Trop d'articles dans le panier.");
  const lines: PricedLine[] = items.map((item) => {
    const product = productsById.get(item.productId);
    if (!product || product.unavailable) throw new PricingError("Un produit n'est plus disponible.");
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QTY_PER_LINE) {
      throw new PricingError("Quantité invalide.");
    }
    const errors = validateSelections(product, item.selections);
    if (errors.length) throw new PricingError(`${product.name} : ${errors[0]}`);
    const clean = cleanSelections(product, item.selections);
    const unit = unitPrice(product, clean);
    return {
      productId: product.id,
      name: product.name,
      quantity: item.quantity,
      unitPrice: unit,
      total: unit * item.quantity,
      options: optionLabels(product, clean),
    };
  });
  return { lines, total: lines.reduce((s, l) => s + l.total, 0) };
}
