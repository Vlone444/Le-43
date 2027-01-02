/**
 * État du restaurant réglé depuis le dashboard : pause des commandes, jours de fermeture, ruptures.
 * Fichier partagé entre le navigateur (affichage) et le serveur (qui refait toujours la vérification).
 */
import { ingredients, ingredientsByKey, NO_SAUCE, products, productsById, SANS_GROUP, type OptionChoice, type OptionGroup, type Product } from "@/content/menu";
import { formatTime, serviceDay } from "@/lib/hours";
import { isGroupVisible, type Selections } from "@/lib/pricing";

export type ShopState = {
  /** Aucune commande avant cette date (ISO), ou null */
  pausedUntil: string | null;
  /** Fermetures exceptionnelles, ex. « 2026-12-31 » (le service du soir compte jusqu'à la fermeture de la nuit) */
  closedDays: string[];
  /**
   * Ruptures : « p:<produit> », « c:<choix> » (une boisson, un supplément, une sauce… partout où il est proposé)
   * ou « i:<ingrédient> » (seulement dans des recettes : sert au dashboard à proposer de couper les plats)
   */
  out: string[];
};

export const OPEN_SHOP: ShopState = { pausedUntil: null, closedDays: [], out: [] };

/* ─── Pause ───────────────────────────────────────────── */

export function isPaused(shop: ShopState, now = new Date()) {
  return !!shop.pausedUntil && new Date(shop.pausedUntil) > now;
}

/** « vers 20h30 », ou « demain » quand la pause couvre toute la fin du service */
export function resumeLabel(until: string, now = new Date()) {
  return serviceDay(new Date(until)) === serviceDay(now) ? `vers ${formatTime(until)}` : "demain";
}

/* ─── Ruptures ────────────────────────────────────────── */

export type OutSet = ReadonlySet<string>;

/** Produits contenus dans d'autres : quand l'un manque, l'autre ne peut plus être vendu. */
const CONTAINS: Record<string, string[]> = {
  "frites-cheddar": ["frites"],
  "frites-cheddar-bacon": ["frites"],
  "menu-etudiant": ["frites"],
  "box-mixte": ["frites", "tenders", "wings", "mozzarella-sticks"],
};

/** Produit dont dépend un choix (ex. « En menu » contient des frites), s'il y en a un. */
function choiceProduct(g: OptionGroup, c: OptionChoice): string | null {
  if (g.id === "formule" && c.id === "menu") return "frites";
  if (g.id === "supplements" && c.id === "frites") return "frites";
  if (g.id === "sandwich") return `panuozzo-${c.id}`;
  return null;
}

/** Choix qui n'ont pas leur propre interrupteur : ils suivent ce qu'ils contiennent. */
const NO_SWITCH = new Set(["formule", "sandwich", "portion", SANS_GROUP]);

export function isChoiceOut(p: Product, g: OptionGroup, c: OptionChoice, out: OutSet): boolean {
  if (!out.size) return false;
  const from = choiceProduct(g, c);
  if (from) {
    const src = productsById.get(from);
    if (out.has(`p:${from}`) || (g.id === "sandwich" && src && isProductOut(src, out))) return true;
  } else if (!NO_SWITCH.has(g.id) && out.has(`c:${c.id}`)) return true;
  // Un choix qui en impose un autre (« En menu » → une boisson) tombe quand il ne reste plus rien à choisir
  return (p.optionGroups ?? []).some(
    (h) =>
      h !== g &&
      h.required &&
      h.visibleWhen?.group === g.id &&
      ([] as string[]).concat(h.visibleWhen.choice).includes(c.id) &&
      h.choices.every((x) => isChoiceOut(p, h, x, out)),
  );
}

export function isProductOut(p: Product, out: OutSet): boolean {
  if (!out.size) return false;
  if (out.has(`p:${p.id}`) || CONTAINS[p.id]?.some((id) => out.has(`p:${id}`))) return true;
  return (p.optionGroups ?? []).some((g) => g.required && !g.visibleWhen && g.choices.every((c) => isChoiceOut(p, g, c, out)));
}

/** Premier élément épuisé d'un article (« Coca-Cola »), ou null si tout est disponible. */
export function soldOutLabel(p: Product, selections: Selections, out: OutSet): string | null {
  if (!out.size) return null;
  if (isProductOut(p, out)) return p.name;
  for (const g of p.optionGroups ?? []) {
    if (!isGroupVisible(g, selections)) continue;
    for (const id of selections[g.id] ?? []) {
      const c = g.choices.find((x) => x.id === id);
      if (c && isChoiceOut(p, g, c, out)) return c.label.split(" : ")[0];
    }
  }
  return null;
}

/* ─── Plats qui contiennent un ingrédient ─────────────── */

/** Plats de la carte dont la recette contient cet ingrédient */
export function dishesWith(key: string): Product[] {
  return (ingredientsByKey.get(key)?.dishes ?? []).flatMap((id) => productsById.get(id) ?? []).filter((p) => !p.unavailable);
}

/** Ce qui manque encore à un plat, à part `except` (« Bacon de bœuf ») */
export function missingIngredients(p: Product, out: OutSet, except: string): string[] {
  return ingredients.filter((i) => i.key !== except && out.has(i.key) && i.dishes.includes(p.id)).map((i) => i.label);
}

/* ─── Liste des interrupteurs du dashboard ────────────── */

export type StockItem = { key: string; label: string };
export type StockGroup = { title: string; items: StockItem[] };

const PRODUCT_GROUPS: [Product["category"], string][] = [
  ["smash-burgers", "Smash burgers"],
  ["panuozzo", "Panuozzo"],
  ["pizzas", "Pizzas"],
  ["salades", "Salades"],
  ["accompagnements-desserts", "Accompagnements et desserts"],
];

export const stockGroups: StockGroup[] = (() => {
  const seen = new Set<string>();
  const choices = (match: (p: Product, g: OptionGroup) => boolean) => {
    const items: StockItem[] = [];
    for (const p of products)
      for (const g of p.optionGroups ?? []) {
        if (NO_SWITCH.has(g.id) || !match(p, g)) continue;
        for (const c of g.choices) {
          if (seen.has(c.id) || c.id === NO_SAUCE || choiceProduct(g, c)) continue;
          seen.add(c.id);
          items.push({ key: `c:${c.id}`, label: ingredientsByKey.get(`c:${c.id}`)?.label ?? c.label });
        }
      }
    return items;
  };
  const drinks = products.filter((p) => p.category === "boissons").map((d) => ({ title: d.name, items: choices((p) => p.id === d.id) }));
  // Ingrédients proposés en option nulle part (à appeler après `choices`, qui remplit `seen`)
  const recipeOnly = (sauce: boolean) => ingredients.filter((i) => !!i.sauce === sauce && !(i.key.startsWith("c:") && seen.has(i.key.slice(2)))).map(({ key, label }) => ({ key, label }));
  const byName = (a: StockItem, b: StockItem) => a.label.localeCompare(b.label, "fr");
  const sauces = [...choices((_, g) => g.id.startsWith("sauce")), ...recipeOnly(true)].sort(byName);
  const marinades = choices((_, g) => g.id === "marinade");
  const rest = [
    { title: "Ingrédients et suppléments", items: [...choices((_, g) => g.id === "supplements"), ...recipeOnly(false)].sort(byName) },
    { title: "Sauces", items: sauces },
    { title: "Marinades", items: marinades },
  ];
  return [
    ...PRODUCT_GROUPS.map(([id, title]) => ({
      title,
      items: products.filter((p) => p.category === id && !p.unavailable).map((p) => ({ key: `p:${p.id}`, label: p.name })),
    })),
    ...drinks,
    ...rest,
  ].filter((g) => g.items.length);
})();

const stockKeys = new Set(stockGroups.flatMap((g) => g.items.map((i) => i.key)));
export const isStockKey = (key: string) => stockKeys.has(key);
