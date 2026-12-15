/**
 * Carte du 43 — source unique de vérité (le serveur recalcule TOUJOURS les prix
 * à partir de ce fichier, jamais à partir de ce qu'envoie le navigateur).
 *
 * Les prix sont en CENTIMES (1250 = 12,50 €).
 *
 * ⚠️ Base de départ : fiches Deliveroo / Uber Eats publiques (déc. 2026).
 *    Les prix des plateformes sont souvent majorés : faire valider chaque prix
 *    et chaque composition par le patron avant la mise en ligne.
 *    Les produits marqués `toConfirm: true` sont des exemples à remplacer.
 *
 * Photos : déposez-les dans /public/images/menu/<id>.webp puis renseignez `image`.
 * Sans photo, une illustration néon est affichée automatiquement.
 */

export type Illustration = "burger" | "pizza" | "panuozzo" | "salad" | "dessert" | "drink" | "fries";

export type OptionChoice = {
  id: string;
  label: string;
  /** Supplément en centimes (0 par défaut) */
  price?: number;
};

export type OptionGroup = {
  id: string;
  label: string;
  type: "single" | "multi";
  required?: boolean;
  /** Nombre max de choix (multi) */
  max?: number;
  choices: OptionChoice[];
  /** N'afficher ce groupe que si un autre groupe a ce choix sélectionné */
  visibleWhen?: { group: string; choice: string };
};

export type Badge = "signature" | "populaire" | "epice" | "nouveau" | "etudiant";

export type Product = {
  id: string;
  category: CategoryId;
  name: string;
  description: string;
  price: number;
  image?: string;
  illustration: Illustration;
  badges?: Badge[];
  optionGroups?: OptionGroup[];
  /** Produit d'exemple ou info non vérifiée */
  toConfirm?: boolean;
  /** Masquer temporairement (rupture) */
  unavailable?: boolean;
};

export type CategoryId = "smash-burgers" | "panuozzo" | "pizzas" | "salades" | "accompagnements-desserts" | "boissons";

export type Category = {
  id: CategoryId;
  name: string;
  tagline: string;
  illustration: Illustration;
};

export const categories: Category[] = [
  { id: "smash-burgers", name: "Smash Burgers", tagline: "Steaks écrasés à la plancha, croûte caramélisée.", illustration: "burger" },
  { id: "panuozzo", name: "Panuozzo", tagline: "Pâte à pizza maison, cuite sur place, garnie généreusement.", illustration: "panuozzo" },
  { id: "pizzas", name: "Pizzas", tagline: "29 cm, pâte maison, base tomate ou crème.", illustration: "pizza" },
  { id: "salades", name: "Salades", tagline: "Fraîches et généreuses.", illustration: "salad" },
  { id: "accompagnements-desserts", name: "Accompagnements & desserts", tagline: "Pour accompagner, et pour finir en beauté.", illustration: "fries" },
  { id: "boissons", name: "Boissons", tagline: "Bien frais, à côté.", illustration: "drink" },
];

/* ─── Groupes d'options réutilisables ───────────────────────────────────── */

const DRINKS: OptionChoice[] = [
  { id: "coca", label: "Coca-Cola 33cl" },
  { id: "coca-zero", label: "Coca-Cola Zéro 33cl" },
  { id: "fanta", label: "Fanta Orange 33cl" },
  { id: "oasis", label: "Oasis Tropical 33cl" },
  { id: "ice-tea", label: "Ice Tea Pêche 33cl" },
  { id: "eau", label: "Eau minérale 50cl" },
];

const burgerFormula: OptionGroup = {
  id: "formule",
  label: "Formule",
  type: "single",
  required: true,
  choices: [
    { id: "seul", label: "Burger seul" },
    { id: "menu", label: "En menu : frites + boisson", price: 350 }, // À CONFIRMER
  ],
};

const menuDrink: OptionGroup = {
  id: "boisson",
  label: "Boisson du menu",
  type: "single",
  required: true,
  choices: DRINKS,
  visibleWhen: { group: "formule", choice: "menu" },
};

const burgerExtras: OptionGroup = {
  id: "supplements",
  label: "Suppléments",
  type: "multi",
  max: 4,
  choices: [
    { id: "steak", label: "Steak smashé en plus", price: 250 },
    { id: "cheddar", label: "Cheddar", price: 100 },
    { id: "bacon", label: "Bacon de bœuf", price: 150 },
    { id: "oeuf", label: "Œuf", price: 100 },
    { id: "jalapenos", label: "Jalapeños", price: 80 },
  ],
};

const burgerSauce: OptionGroup = {
  id: "sauce",
  label: "Sauce",
  type: "single",
  required: true,
  choices: [
    { id: "le43", label: "Sauce Le 43 (maison)" },
    { id: "burger", label: "Sauce burger" },
    { id: "algerienne", label: "Algérienne" },
    { id: "samourai", label: "Samouraï" },
    { id: "bbq", label: "Barbecue" },
  ],
};

const pizzaExtras: OptionGroup = {
  id: "supplements",
  label: "Suppléments",
  type: "multi",
  max: 3,
  choices: [
    { id: "mozza", label: "Mozzarella", price: 150 },
    { id: "viande", label: "Viande en plus", price: 200 },
    { id: "oeuf", label: "Œuf", price: 100 },
    { id: "champignons", label: "Champignons", price: 100 },
  ],
};

const panuozzoExtras: OptionGroup = {
  id: "supplements",
  label: "Suppléments",
  type: "multi",
  max: 3,
  choices: [
    { id: "cheddar", label: "Cheddar", price: 100 },
    { id: "viande", label: "Viande en plus", price: 200 },
    { id: "frites", label: "Frites dedans", price: 100 },
  ],
};

/* ─── Produits ──────────────────────────────────────────────────────────── */

export const products: Product[] = [
  // Smash burgers
  {
    id: "le-43-authentique",
    category: "smash-burgers",
    name: "Le 43 Authentique",
    description: "2 steaks smashés, cheddar, bacon de bœuf fumé, œuf, oignons, pickles, sauce Le 43.",
    price: 1400,
    illustration: "burger",
    badges: ["signature"],
    optionGroups: [burgerFormula, menuDrink, burgerExtras],
  },
  {
    id: "double-cheese",
    category: "smash-burgers",
    name: "Double Cheese",
    description: "2 steaks smashés, double cheddar fondu, oignons, pickles.",
    price: 1150,
    illustration: "burger",
    badges: ["populaire"],
    optionGroups: [burgerFormula, menuDrink, burgerSauce, burgerExtras],
  },
  {
    id: "le-bacon",
    category: "smash-burgers",
    name: "Le Bacon",
    description: "Steaks smashés, cheddar, bacon de bœuf croustillant, oignons caramélisés.",
    price: 1250,
    illustration: "burger",
    optionGroups: [burgerFormula, menuDrink, burgerSauce, burgerExtras],
    toConfirm: true,
  },
  {
    id: "le-spicy",
    category: "smash-burgers",
    name: "Le Spicy",
    description: "Steaks smashés, cheddar, jalapeños, oignons, sauce piquante.",
    price: 1250,
    illustration: "burger",
    badges: ["epice"],
    optionGroups: [burgerFormula, menuDrink, burgerExtras],
    toConfirm: true,
  },
  {
    id: "le-crispy",
    category: "smash-burgers",
    name: "Le Crispy",
    description: "Poulet croustillant, cheddar, salade, sauce maison.",
    price: 1250,
    illustration: "burger",
    optionGroups: [burgerFormula, menuDrink, burgerSauce, burgerExtras],
    toConfirm: true,
  },
  {
    id: "le-kiri",
    category: "smash-burgers",
    name: "Le Kiri",
    description: "Steaks smashés, Kiri fondant, cheddar, oignons.",
    price: 1250,
    illustration: "burger",
    optionGroups: [burgerFormula, menuDrink, burgerSauce, burgerExtras],
    toConfirm: true,
  },
  {
    id: "chevre-miel",
    category: "smash-burgers",
    name: "Chèvre Miel",
    description: "Steaks smashés, chèvre, miel, oignons caramélisés.",
    price: 1250,
    illustration: "burger",
    optionGroups: [burgerFormula, menuDrink, burgerSauce, burgerExtras],
    toConfirm: true,
  },
  {
    id: "petit-cheese",
    category: "smash-burgers",
    name: "Petit Cheese",
    description: "1 steak smashé, cheddar, oignons, pickles.",
    price: 715,
    illustration: "burger",
    optionGroups: [burgerFormula, menuDrink, burgerSauce, burgerExtras],
  },
  {
    id: "menu-etudiant",
    category: "smash-burgers",
    name: "Menu Étudiant",
    description: "Petit Cheese + frites + boisson. Sur présentation de la carte étudiante au retrait.",
    price: 890,
    illustration: "fries",
    badges: ["etudiant"],
    optionGroups: [{ ...menuDrink, visibleWhen: undefined, label: "Boisson" }],
  },

  // Panuozzo
  {
    id: "panuozzo-curry",
    category: "panuozzo",
    name: "Panuozzo Curry",
    description: "Pâte à pizza maison cuite sur place, poulet mariné au curry, mozzarella, crème.",
    price: 1250,
    illustration: "panuozzo",
    badges: ["populaire"],
    optionGroups: [panuozzoExtras],
    toConfirm: true,
  },
  {
    id: "panuozzo-kebab",
    category: "panuozzo",
    name: "Panuozzo Kebab",
    description: "Pâte à pizza maison cuite sur place, viande kebab, mozzarella, oignons, sauce blanche.",
    price: 1290,
    illustration: "panuozzo",
    optionGroups: [panuozzoExtras],
    toConfirm: true,
  },

  // Pizzas (29 cm)
  {
    id: "pizza-regina",
    category: "pizzas",
    name: "Regina",
    description: "Base tomate, mozzarella, jambon de dinde, champignons.",
    price: 1350,
    illustration: "pizza",
    optionGroups: [pizzaExtras],
    toConfirm: true,
  },
  {
    id: "pizza-burger",
    category: "pizzas",
    name: "Pizza Burger",
    description: "Base tomate, mozzarella, viande hachée, cheddar, oignons, sauce burger.",
    price: 1250,
    illustration: "pizza",
    badges: ["nouveau"],
    optionGroups: [pizzaExtras],
    toConfirm: true,
  },
  {
    id: "pizza-kebab",
    category: "pizzas",
    name: "Kebab",
    description: "Base tomate, mozzarella, viande kebab, oignons, sauce blanche.",
    price: 1450,
    illustration: "pizza",
    optionGroups: [pizzaExtras],
    toConfirm: true,
  },
  {
    id: "pizza-savoyarde",
    category: "pizzas",
    name: "Savoyarde",
    description: "Base crème, mozzarella, pommes de terre, lardons de dinde, reblochon.",
    price: 1450,
    illustration: "pizza",
    optionGroups: [pizzaExtras],
    toConfirm: true,
  },
  {
    id: "pizza-campagnarde",
    category: "pizzas",
    name: "Campagnarde",
    description: "Base crème, mozzarella, poulet, pommes de terre, oignons.",
    price: 1450,
    illustration: "pizza",
    optionGroups: [pizzaExtras],
    toConfirm: true,
  },
  {
    id: "pizza-saumon",
    category: "pizzas",
    name: "Saumon",
    description: "Base crème, mozzarella, saumon, citron, aneth.",
    price: 1450,
    illustration: "pizza",
    optionGroups: [pizzaExtras],
    toConfirm: true,
  },

  // Salades — EXEMPLES : à remplacer par les vraies salades du 43
  {
    id: "salade-cesar",
    category: "salades",
    name: "Salade César",
    description: "Exemple — à remplacer par les vraies salades du 43.",
    price: 900,
    illustration: "salad",
    toConfirm: true,
  },
  {
    id: "salade-chevre",
    category: "salades",
    name: "Salade chèvre chaud",
    description: "Exemple — à remplacer par les vraies salades du 43.",
    price: 900,
    illustration: "salad",
    toConfirm: true,
  },

  // Accompagnements & desserts — desserts : EXEMPLES, aucun trouvé sur les fiches publiques
  {
    id: "frites",
    category: "accompagnements-desserts",
    name: "Frites maison",
    description: "Portion de frites croustillantes.",
    price: 300,
    illustration: "fries",
    toConfirm: true,
  },
  {
    id: "tiramisu",
    category: "accompagnements-desserts",
    name: "Tiramisu maison",
    description: "Exemple — à remplacer par les vrais desserts du 43.",
    price: 400,
    illustration: "dessert",
    toConfirm: true,
  },
  {
    id: "cookie",
    category: "accompagnements-desserts",
    name: "Cookie géant",
    description: "Exemple — à remplacer par les vrais desserts du 43.",
    price: 300,
    illustration: "dessert",
    toConfirm: true,
  },
  {
    id: "fondant",
    category: "accompagnements-desserts",
    name: "Fondant au chocolat",
    description: "Exemple — à remplacer par les vrais desserts du 43.",
    price: 400,
    illustration: "dessert",
    toConfirm: true,
  },

  // Boissons
  {
    id: "canette",
    category: "boissons",
    name: "Canette 33cl",
    description: "Coca-Cola, Coca Zéro, Fanta, Oasis ou Ice Tea.",
    price: 200,
    illustration: "drink",
    optionGroups: [{ id: "boisson", label: "Boisson", type: "single", required: true, choices: DRINKS.filter((d) => d.id !== "eau") }],
    toConfirm: true,
  },
  {
    id: "eau",
    category: "boissons",
    name: "Eau minérale 50cl",
    description: "Plate.",
    price: 150,
    illustration: "drink",
    toConfirm: true,
  },
];

export const productsById = new Map(products.map((p) => [p.id, p]));

export const categoriesById = new Map(categories.map((c) => [c.id, c]));

/** URL de la page d'une catégorie (une page par catégorie). */
export const categoryHref = (id: CategoryId) => `/commander/${id}`;

/** URL de la fiche d'un produit (ouvre la fenêtre du produit sur la page de sa catégorie). */
export function productHref(id: string) {
  const p = productsById.get(id);
  return p ? `${categoryHref(p.category)}?produit=${p.id}` : "/commander";
}

export function productsByCategory(id: CategoryId) {
  return products.filter((p) => p.category === id && !p.unavailable);
}

export const BADGE_LABELS: Record<Badge, string> = {
  signature: "Signature",
  populaire: "Populaire",
  epice: "Épicé",
  nouveau: "Nouveau",
  etudiant: "Étudiant",
};

/** « Nos signatures » sur l'accueil : deux smash, un panuozzo, une pizza (À CONFIRMER par Le 43). */
export const SIGNATURE_IDS = ["le-43-authentique", "double-cheese", "panuozzo-curry", "pizza-burger"];
