/**
 * Carte du 43 — source unique de vérité (le serveur recalcule TOUJOURS les prix
 * à partir de ce fichier, jamais à partir de ce qu'envoie le navigateur).
 *
 * Les prix sont en CENTIMES (1250 = 12,50 €).
 *
 * Source : la carte Uber Eats du 43 (noms, compositions, prix), fournie par le
 *    restaurant en déc. 2026. ⚠️ Les prix Uber Eats sont un peu plus chers qu'au
 *    comptoir : les remplacer par les prix du restaurant (à fournir par Le 43).
 *    Les produits marqués `toConfirm: true` ont une info manquante (badge « À confirmer »).
 *
 * Photos : déposez-les dans /public/images/menu/<id>.webp puis ajoutez l'id à `PHOTOS`
 * (photo avec fond) ou à `CUTOUT_PHOTOS` (photo détourée, fond transparent).
 * Sans photo, une illustration néon est affichée automatiquement.
 */

export type Illustration = "burger" | "pizza" | "panuozzo" | "salad" | "dessert" | "drink" | "fries";

export type OptionChoice = {
  id: string;
  label: string;
  /** Supplément en centimes (0 par défaut) */
  price?: number;
  /** Photo détourée du choix (ex. la canette choisie) */
  image?: string;
};

export type OptionGroup = {
  id: string;
  label: string;
  type: "single" | "multi";
  required?: boolean;
  /** Nombre max de choix (multi) */
  max?: number;
  choices: OptionChoice[];
  /** N'afficher ce groupe que si un autre groupe a l'un de ces choix sélectionné */
  visibleWhen?: { group: string; choice: string | string[] };
};

export type Badge = "signature" | "populaire" | "epice" | "nouveau" | "etudiant";

export type Product = {
  id: string;
  category: CategoryId;
  name: string;
  description: string;
  price: number;
  image?: string;
  /** `image` est détourée (fond transparent) : montrée en entier, sans recadrage */
  cutout?: boolean;
  illustration: Illustration;
  badges?: Badge[];
  optionGroups?: OptionGroup[];
  /** Sous-titre dans la page de la catégorie (ex. « Base tomate ») */
  section?: string;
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
  /** Vignette de l'onglet (sinon l'illustration) */
  image?: string;
  cutout?: boolean;
  /** Sous-titres côte à côte (ex. pizzas : base tomate à gauche, base crème à droite) */
  sideBySide?: boolean;
};

export const categories: Category[] = [
  { id: "smash-burgers", name: "Smash Burgers", tagline: "Steaks écrasés à la plancha, croûte caramélisée.", illustration: "burger" },
  { id: "panuozzo", name: "Panuozzo", tagline: "Pâte à pizza maison, cuite sur place, garnie généreusement.", illustration: "panuozzo" },
  { id: "pizzas", name: "Pizzas", tagline: "29 cm, pâte maison, base tomate ou crème.", illustration: "pizza", sideBySide: true },
  { id: "salades", name: "Salades", tagline: "Fraîches et généreuses.", illustration: "salad", image: "/images/menu/salade-chevre.webp" },
  { id: "accompagnements-desserts", name: "Accompagnements & desserts", tagline: "Frites maison, snacking, et de quoi finir en beauté.", illustration: "fries", image: "/images/menu/accompagnements-desserts.webp", cutout: true },
  { id: "boissons", name: "Boissons", tagline: "Bien frais, à côté.", illustration: "drink", image: "/images/menu/boissons.webp", cutout: true },
];

/* ─── Groupes d'options réutilisables ───────────────────────────────────── */

/** Canettes 33 cl : à l'unité et au choix dans les menus burgers. */
const CANS_LIST: OptionChoice[] = [
  { id: "coca", label: "Coca-Cola" },
  { id: "coca-zero", label: "Coca-Cola zéro" },
  { id: "coca-cherry", label: "Coca-Cola cherry" },
  { id: "coca-vanille", label: "Coca-Cola vanille" },
  { id: "fanta-orange", label: "Fanta orange" },
  { id: "fanta-dragon", label: "Fanta fruit du dragon" },
  { id: "oasis-tropical", label: "Oasis tropical" },
  { id: "oasis-pomme-poire", label: "Oasis pomme poire" },
  { id: "oasis-pomme-cassis", label: "Oasis pomme cassis" },
  { id: "oasis-tea-peche", label: "Oasis tea pêche" },
  { id: "7up", label: "7 Up" },
  { id: "7up-cherry", label: "7 Up cherry" },
  { id: "7up-mojito", label: "7 Up mojito" },
  { id: "perrier", label: "Perrier" },
  { id: "san-pellegrino", label: "San Pellegrino limonata" },
  { id: "canada-dry", label: "Canada Dry" },
];

/** Canettes dont on a la photo détourée : /public/images/menu/boissons/<id>.webp */
const CAN_PHOTOS = new Set(["coca", "coca-zero", "coca-cherry", "coca-vanille", "fanta-orange", "fanta-dragon", "oasis-tropical", "oasis-pomme-poire", "7up", "7up-cherry", "7up-mojito", "perrier", "san-pellegrino"]);
const CANS: OptionChoice[] = CANS_LIST.map((c) => (CAN_PHOTOS.has(c.id) ? { ...c, image: `/images/menu/boissons/${c.id}.webp` } : c));

/** Formule d'un burger : seul, ou en menu (frites maison + boisson 33 cl).
 *  `menuExtra` = prix du menu − prix du burger seul (centimes), d'après la carte Uber Eats. */
function burgerFormula(menuExtra: number): OptionGroup {
  return {
    id: "formule",
    label: "Formule",
    type: "single",
    required: true,
    choices: [
      { id: "seul", label: "Burger seul" },
      { id: "menu", label: "En menu : frites maison + boisson 33 cl", price: menuExtra },
    ],
  };
}

/** Formule d'un panuozzo : seul, ou en menu (frites maison + boisson 33 cl).
 *  Même économie que les menus burgers (frites + canette vendues à part = 6,90 €). À CONFIRMER par Le 43. */
const PANUOZZO_MENU_EXTRA = 350;
const panuozzoFormula: OptionGroup = {
  id: "formule",
  label: "Formule",
  type: "single",
  required: true,
  choices: [
    { id: "seul", label: "Panuozzo seul" },
    { id: "menu", label: "En menu : frites maison + boisson 33 cl", price: PANUOZZO_MENU_EXTRA },
  ],
};

/** Pizza : de 1 à 3 boissons 33 cl en plus, au prix de la canette (le nombre choisi ouvre autant de choix de boisson). */
const CAN_PRICE = 290;
const pizzaFormula: OptionGroup = {
  id: "formule",
  label: "Boissons avec la pizza",
  type: "single",
  required: true,
  choices: [
    { id: "seule", label: "Pizza seule" },
    { id: "b1", label: "+ 1 boisson 33 cl", price: CAN_PRICE },
    { id: "b2", label: "+ 2 boissons 33 cl", price: CAN_PRICE * 2 },
    { id: "b3", label: "+ 3 boissons 33 cl", price: CAN_PRICE * 3 },
  ],
};
const pizzaDrink = (n: 1 | 2 | 3): OptionGroup => ({
  id: n === 1 ? "boisson" : `boisson${n}`,
  label: `Boisson ${n} (33 cl)`,
  type: "single",
  required: true,
  choices: CANS,
  visibleWhen: { group: "formule", choice: (["b1", "b2", "b3"] as const).slice(n - 1) },
});

const menuDrink: OptionGroup = {
  id: "boisson",
  label: "Boisson du menu (33 cl)",
  type: "single",
  required: true,
  choices: CANS,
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

const SAUCES: OptionChoice[] = [
  { id: "le43", label: "Sauce Le 43 (maison)" },
  { id: "burger", label: "Sauce burger" },
  { id: "algerienne", label: "Algérienne" },
  { id: "samourai", label: "Samouraï" },
  { id: "bbq", label: "Barbecue" },
];

const sauceChoice: OptionGroup = { id: "sauce", label: "Sauce", type: "single", required: true, choices: SAUCES };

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

const burger = (p: Omit<Product, "category" | "illustration" | "optionGroups">, menuExtra: number): Product => ({
  ...p,
  category: "smash-burgers",
  illustration: "burger",
  optionGroups: [burgerFormula(menuExtra), menuDrink, burgerExtras],
});

const panuozzo = (p: Omit<Product, "category" | "illustration" | "price"> & { price?: number }, groups: OptionGroup[] = [sauceChoice]): Product => ({
  price: 990,
  ...p,
  category: "panuozzo",
  illustration: "panuozzo",
  optionGroups: [panuozzoFormula, menuDrink, ...groups, panuozzoExtras],
});

const pizza = (section: "Base tomate" | "Base crème fraîche", id: string, name: string, description: string, price: number, badges?: Badge[]): Product => ({
  id,
  category: "pizzas",
  section,
  name,
  description,
  price,
  illustration: "pizza",
  badges,
  optionGroups: [pizzaFormula, pizzaDrink(1), pizzaDrink(2), pizzaDrink(3), pizzaExtras],
});

const side = (p: Omit<Product, "category">): Product => ({ ...p, category: "accompagnements-desserts" });

const baseProducts: Product[] = [
  // Smash burgers — le menu (frites maison + boisson 33 cl) est une option de chaque burger
  burger({ id: "le-43-authentique", name: "Le 43 burger", description: "2 steaks smashés, Cheddar, bacon fumé, œuf au plat, oignons, cornichons et sauces Le 43.", price: 1500, badges: ["signature"] }, 250),
  burger({ id: "double-cheese", name: "Double cheeseburger", description: "2 steaks smashés, Cheddar, oignons rouges, ketchup et mayonnaise.", price: 1150, badges: ["populaire"] }, 350),
  burger({ id: "montagnard", name: "Montagnard burger", description: "2 steaks smashés, raclette, lardons et oignons.", price: 1550, badges: ["populaire"] }, 150),
  burger({ id: "le-bacon", name: "Bacon burger", description: "2 steaks smashés, Cheddar, bacon fumé, tomates, cornichons et sauce burger.", price: 1430 }, 170),
  burger({ id: "le-spicy", name: "Spicy burger", description: "2 steaks smashés, Cheddar, jalapeños, oignons rouges et sauce spicy.", price: 1430, badges: ["epice"] }, 170),
  burger({ id: "le-crispy", name: "Crispy burger", description: "Poulet pané, Cheddar, tomates, oignons rouges et sauce deluxe.", price: 1430 }, 170),
  burger({ id: "chevre-miel", name: "Burger chèvre miel", description: "2 steaks smashés, fromage de chèvre Président, miel, oignons rouges et sauce moutarde miel.", price: 1550 }, 150),
  burger({ id: "le-kiri", name: "Burger Kiri", description: "2 steaks smashés, Kiri, oignons rouges et sauce fromagère.", price: 1290 }, 350),
  burger({ id: "petit-cheese", name: "Petit cheeseburger", description: "1 steak smashé, Cheddar et sauce burger.", price: 630, badges: ["populaire"] }, 270),

  // Panuozzo (sauce au choix)
  panuozzo(
    { id: "panuozzo-poulet", name: "Panuozzo poulet", description: "Poulet mariné tandoori ou curry, salade, tomates, oignons et sauce au choix.", badges: ["populaire"] },
    [{ id: "marinade", label: "Marinade du poulet", type: "single", required: true, choices: [{ id: "tandoori", label: "Tandoori" }, { id: "curry", label: "Curry" }] }, sauceChoice],
  ),
  panuozzo({ id: "panuozzo-kefta", name: "Panuozzo kefta", description: "Kefta de veau, salade, tomates, oignons et sauce au choix." }),
  panuozzo({ id: "panuozzo-merguez", name: "Panuozzo merguez", description: "Merguez, salade, tomates, oignons et sauce au choix." }),
  panuozzo({ id: "panuozzo-noix-de-veau", name: "Panuozzo noix de veau", description: "Noix de veau, salade, tomates, oignons et sauce au choix.", price: 1050 }),
  panuozzo({ id: "panuozzo-poulet-cesar", name: "Panuozzo poulet César", description: "Poulet pané, salade, tomates, oignons, sauce César et Parmesan râpé." }, []),

  // Pizzas
  pizza("Base tomate", "pizza-margherita", "Pizza Margherita", "Mozzarella, basilic et origan.", 1100, ["populaire"]),
  pizza("Base tomate", "pizza-regina", "Pizza Régina", "Mozzarella, jambon et champignons.", 1150, ["populaire"]),
  pizza("Base tomate", "pizza-napolitaine", "Pizza napolitaine", "Mozzarella, anchois, câpres, olives et origan.", 1150),
  pizza("Base tomate", "pizza-campagnarde", "Pizza campagnarde", "Mozzarella, jambon, lardons, champignons et oignons.", 1150),
  pizza("Base tomate", "pizza-chevre-miel", "Pizza chèvre miel", "Mozzarella, chèvre, miel et noix.", 1100),
  pizza("Base tomate", "pizza-calzone", "Pizza calzone", "Mozzarella, jambon, champignons et œuf.", 1180),
  pizza("Base tomate", "pizza-kebab", "Pizza kebab", "Mozzarella, viande kebab, oignons et sauce blanche.", 1200),
  pizza("Base tomate", "pizza-orientale", "Pizza orientale", "Mozzarella, merguez, poivrons et oignons.", 1200),
  pizza("Base tomate", "pizza-nicoise", "Pizza niçoise", "Mozzarella, thon, anchois, oignons, olives et origan.", 1200),
  pizza("Base tomate", "pizza-4-fromages", "Pizza 4 fromages", "Mozzarella, chèvre, bleu et Emmental.", 1200),
  pizza("Base tomate", "pizza-burger", "Pizza burger", "Mozzarella, viande hachée, oignons, Cheddar et sauce burger.", 1250),
  pizza("Base tomate", "pizza-chicken-bbq", "Pizza chicken bbq", "Mozzarella, poulet, oignons rouges et sauce BBQ.", 1250),
  pizza("Base crème fraîche", "pizza-flamme", "Pizza flamme", "Mozzarella, lardons et oignons.", 1050, ["populaire"]),
  pizza("Base crème fraîche", "pizza-saumon", "Pizza saumon", "Mozzarella, saumon fumé, oignons rouges et aneth.", 1200, ["populaire"]),
  pizza("Base crème fraîche", "pizza-savoyarde", "Pizza savoyarde", "Mozzarella, pommes de terre, lardons, Reblochon et oignons.", 1200),
  pizza("Base crème fraîche", "pizza-raclette", "Pizza raclette", "Mozzarella, pommes de terre, lardons et raclette.", 1200),
  pizza("Base crème fraîche", "pizza-cremeuse", "Pizza crémeuse", "Mozzarella, pommes de terre, jambon, Camembert et oignons.", 1200),
  pizza("Base crème fraîche", "pizza-chevre-creme", "Pizza chèvre crème", "Mozzarella, chèvre, miel et noix.", 1250),

  // Salades
  { id: "salade-chevre", category: "salades", name: "Salade chèvre chaud", description: "Salade, chèvre chaud, miel, noix, tomates et sauce miel.", price: 890, illustration: "salad", badges: ["populaire"] },
  { id: "salade-thon", category: "salades", name: "Salade thon", description: "Salade, maïs, thon, tomates et sauce cocktail.", price: 890, illustration: "salad" },
  { id: "salade-cesar", category: "salades", name: "Salade César", description: "Poulet, croûtons, Parmesan, oignons et sauce César.", price: 890, illustration: "salad" },

  // Accompagnements & desserts
  side({ id: "frites", section: "Accompagnements", name: "Frites maison", description: "Portion de frites maison.", price: 400, illustration: "fries" }),
  side({ id: "frites-cheddar", section: "Accompagnements", name: "Frites Cheddar", description: "Frites maison nappées de Cheddar.", price: 450, illustration: "fries" }),
  side({ id: "frites-cheddar-bacon", section: "Accompagnements", name: "Frites Cheddar bacon", description: "Frites maison, Cheddar et bacon.", price: 550, illustration: "fries" }),
  // Snacking : « nombre de pièces au choix » sur Uber Eats — quantités et prix par quantité à fournir
  side({ id: "mozzarella-sticks", section: "Snacking", name: "Mozzarella sticks", description: "Nombre de pièces au choix.", price: 500, illustration: "fries", badges: ["populaire"], toConfirm: true }),
  side({ id: "tenders", section: "Snacking", name: "Tenders", description: "Nombre de pièces au choix.", price: 600, illustration: "fries", badges: ["populaire"], toConfirm: true }),
  side({ id: "wings", section: "Snacking", name: "Wings", description: "Nombre de pièces au choix.", price: 490, illustration: "fries", toConfirm: true }),
  side({ id: "onion-rings", section: "Snacking", name: "Onion rings", description: "Nombre de pièces au choix.", price: 450, illustration: "fries", toConfirm: true }),
  side({ id: "nuggets", section: "Snacking", name: "Nuggets", description: "Nombre de pièces au choix.", price: 350, illustration: "fries", toConfirm: true }),
  side({
    id: "box-mixte",
    section: "Snacking",
    name: "Box mixte",
    description: "4 tenders, 4 wings, 4 Mozzarella sticks, frites et 2 sauces au choix.",
    price: 1590,
    illustration: "fries",
    optionGroups: [{ id: "sauces", label: "2 sauces au choix", type: "multi", max: 2, choices: SAUCES }],
  }),
  side({ id: "fondant", section: "Desserts", name: "Fondant chocolat", description: "Servi avec crème anglaise, chantilly et coulis de fruit.", price: 550, illustration: "dessert", badges: ["populaire"] }),
  side({ id: "tarte-citron", section: "Desserts", name: "Tarte au citron", description: "Tarte au citron.", price: 550, illustration: "dessert" }),
  side({ id: "tarte-daim", section: "Desserts", name: "Tarte Daim", description: "Tarte au Daim.", price: 550, illustration: "dessert" }),

  // Boissons
  {
    id: "canette",
    category: "boissons",
    name: "Canette 33 cl",
    description: "Coca-Cola, Fanta, Oasis, 7 Up, Perrier, San Pellegrino, Canada Dry…",
    price: 290,
    illustration: "drink",
    image: "/images/menu/boissons.webp",
    cutout: true,
    optionGroups: [{ id: "boisson", label: "Boisson", type: "single", required: true, choices: CANS }],
  },
  {
    id: "eau",
    category: "boissons",
    name: "Eau 50 cl",
    description: "Cristaline, Volvic citron ou Volvic exotique.",
    price: 290,
    illustration: "drink",
    optionGroups: [
      {
        id: "boisson",
        label: "Boisson",
        type: "single",
        required: true,
        choices: [
          { id: "cristaline", label: "Cristaline" },
          { id: "volvic-citron", label: "Volvic citron" },
          { id: "volvic-exotique", label: "Volvic exotique" },
        ],
      },
    ],
  },
  {
    id: "red-bull",
    category: "boissons",
    name: "Red Bull",
    description: "Standard, agrumes, pêche blanche ou abricot.",
    price: 300,
    illustration: "drink",
    optionGroups: [
      {
        id: "boisson",
        label: "Parfum",
        type: "single",
        required: true,
        choices: [
          { id: "standard", label: "Standard" },
          { id: "agrumes", label: "Agrumes" },
          { id: "peche-blanche", label: "Pêche blanche" },
          { id: "abricot", label: "Abricot" },
        ],
      },
    ],
  },
];

/** Photos produits : /public/images/menu/<id>.webp (id du produit). Sans photo → illustration néon. */
const PHOTOS = new Set([
  "le-43-authentique",
  "double-cheese",
  "montagnard",
  "le-bacon",
  "le-spicy",
  "le-crispy",
  "le-kiri",
  "chevre-miel",
  "petit-cheese",
  "panuozzo-poulet",
  "panuozzo-kefta",
  "panuozzo-merguez",
  "panuozzo-noix-de-veau",
  "pizza-napolitaine",
  "pizza-regina",
  "pizza-kebab",
  "pizza-flamme",
  "pizza-saumon",
  "fondant",
  "tarte-citron",
  "frites",
  "salade-chevre",
  "salade-thon",
  "salade-cesar",
]);

/** Photos détourées (fond transparent) : /public/images/menu/<id>.webp */
const CUTOUT_PHOTOS = new Set(["eau", "red-bull"]);

export const products: Product[] = baseProducts.map((p) => {
  if (p.image) return p;
  if (PHOTOS.has(p.id)) return { ...p, image: `/images/menu/${p.id}.webp` };
  if (CUTOUT_PHOTOS.has(p.id)) return { ...p, image: `/images/menu/${p.id}.webp`, cutout: true };
  return p;
});

/**
 * Visuel d'un produit pour des choix donnés : pour une boisson, la photo du parfum choisi
 * (ex. la canette de Fanta) ; sinon la photo du produit.
 */
export function productVisual(p: Product, selections?: Record<string, string[]>): { image?: string; cutout?: boolean } {
  if (p.category === "boissons" && selections) {
    for (const g of p.optionGroups ?? []) {
      const id = selections[g.id]?.[0];
      const image = id && g.choices.find((c) => c.id === id)?.image;
      if (image) return { image, cutout: true };
    }
  }
  return { image: p.image, cutout: p.cutout };
}

export const productsById = new Map(products.map((p) => [p.id, p]));

export const categoriesById = new Map(categories.map((c) => [c.id, c]));

/** Lien vers une catégorie : toute la carte est sur /commander, une section par catégorie. */
export const categoryHref = (id: CategoryId) => `/commander#${id}`;

/** URL de la fiche d'un produit (ouvre la fenêtre du produit sur la carte).
 *  `menu` : burger avec la formule « en menu » déjà choisie. */
export function productHref(id: string, opts?: { menu?: boolean }) {
  const p = productsById.get(id);
  if (!p) return "/commander";
  return `/commander?produit=${p.id}${opts?.menu ? "&formule=menu" : ""}`;
}

/** Prix « en menu » d'un burger (burger + supplément de la formule), sinon prix seul. */
export function menuPrice(p: Product) {
  const extra = p.optionGroups?.find((g) => g.id === "formule")?.choices.find((c) => c.id === "menu")?.price ?? 0;
  return p.price + extra;
}

/** « Articles en vedette » d'Uber Eats, dans le même ordre (les 3 premiers : les plus aimés). */
export const FEATURED: { id: string; menu?: boolean }[] = [
  { id: "double-cheese" },
  { id: "montagnard" },
  { id: "panuozzo-poulet" },
  { id: "frites" },
  { id: "petit-cheese" },
  { id: "mozzarella-sticks" },
  { id: "le-bacon", menu: true },
  { id: "le-43-authentique", menu: true },
  { id: "panuozzo-noix-de-veau" },
  { id: "panuozzo-kefta" },
  { id: "le-kiri", menu: true },
  { id: "montagnard", menu: true },
];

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
export const SIGNATURE_IDS = ["le-43-authentique", "double-cheese", "panuozzo-poulet", "pizza-burger"];
