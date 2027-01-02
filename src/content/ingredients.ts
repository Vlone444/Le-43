/**
 * Ingrédients et plats qui en contiennent, d'après les compositions de `menu.ts`.
 * À compléter quand un plat est ajouté ou change de recette. Sert à deux choses :
 *  - au client : la section « Non merci, sans… » de chaque plat ;
 *  - au dashboard (onglet Stock) : quand un ingrédient manque, il propose de couper ces plats aussi.
 *
 * Clé « c:<choix> » : l'ingrédient peut aussi être un choix (supplément, sauce).
 * Clé « i:<nom> »   : il n'est que dans les recettes ; le couper ne change rien sur le site tout seul.
 * Les accompagnements vendus seuls (frites, tenders…) n'y sont pas : leurs menus suivent déjà.
 */
import type { Product } from "./menu";

export type Ingredient = {
  key: string;
  label: string;
  sauce?: boolean;
  /** `false` : la base du plat, le client ne peut pas l'enlever. Un texte : comment le dire après « Sans ». */
  sans?: string | false;
  dishes: string[];
};

export function buildIngredients(products: Product[]): Ingredient[] {
  const ids = (match: (p: Product) => boolean) => products.filter(match).map((p) => p.id);
  const burgers = ids((p) => p.category === "smash-burgers");
  const pizzas = ids((p) => p.category === "pizzas");
  const panuozzos = ids((p) => p.category === "panuozzo" && p.id !== "menu-etudiant"); // le menu étudiant suit les panuozzo

  return [
    // Bases
    { key: "i:pain-burger", label: "Pain burger", sans: false, dishes: burgers },
    { key: "i:pate-pizza", label: "Pâte à pizza", sans: false, dishes: [...pizzas, ...panuozzos] },
    { key: "i:sauce-tomate", label: "Sauce tomate", sans: false, dishes: ids((p) => p.section === "Base tomate") },
    { key: "i:creme-fraiche", label: "Crème fraîche", sans: false, dishes: ids((p) => p.section === "Base crème fraîche") },

    // Viandes et poissons
    { key: "c:steak", label: "Steak smashé", sans: false, dishes: burgers.filter((id) => id !== "le-crispy") },
    { key: "c:bacon", label: "Bacon de bœuf", sans: "bacon", dishes: ["le-43-authentique", "le-bacon", "frites-cheddar-bacon"] },
    { key: "i:poulet-pane", label: "Poulet pané", sans: false, dishes: ["le-crispy", "panuozzo-poulet-cesar"] },
    { key: "c:poulet", label: "Poulet", sans: false, dishes: ["panuozzo-poulet", "pizza-chicken-bbq", "salade-cesar"] },
    { key: "i:kefta", label: "Kefta de veau", sans: false, dishes: ["panuozzo-kefta"] },
    { key: "i:noix-de-veau", label: "Noix de veau", sans: false, dishes: ["panuozzo-noix-de-veau"] },
    { key: "c:merguez", label: "Merguez", sans: false, dishes: ["panuozzo-merguez", "pizza-orientale"] },
    { key: "c:kebab", label: "Viande kebab", sans: false, dishes: ["pizza-kebab"] },
    { key: "c:viande-hachee", label: "Viande hachée", sans: false, dishes: ["pizza-burger"] },
    { key: "c:jambon", label: "Jambon", dishes: ["pizza-regina", "pizza-campagnarde", "pizza-calzone", "pizza-cremeuse"] },
    { key: "c:lardons", label: "Lardons", dishes: ["montagnard", "pizza-campagnarde", "pizza-flamme", "pizza-savoyarde", "pizza-raclette"] },
    { key: "c:thon", label: "Thon", dishes: ["pizza-nicoise", "salade-thon"] },
    { key: "c:anchois", label: "Anchois", dishes: ["pizza-napolitaine", "pizza-nicoise"] },
    { key: "c:saumon-fume", label: "Saumon fumé", dishes: ["pizza-saumon"] },

    // Fromages et œuf
    { key: "c:cheddar", label: "Cheddar", dishes: ["le-43-authentique", "double-cheese", "le-bacon", "le-spicy", "le-crispy", "petit-cheese", "pizza-burger", "frites-cheddar", "frites-cheddar-bacon"] },
    { key: "i:mozzarella", label: "Mozzarella", sans: false, dishes: pizzas },
    { key: "c:chevre", label: "Chèvre", dishes: ["chevre-miel", "pizza-chevre-miel", "pizza-4-fromages", "pizza-chevre-creme", "salade-chevre"] },
    { key: "c:raclette", label: "Raclette", dishes: ["montagnard", "pizza-raclette"] },
    { key: "c:reblochon", label: "Reblochon", dishes: ["pizza-savoyarde"] },
    { key: "c:bleu", label: "Bleu", dishes: ["pizza-4-fromages"] },
    { key: "c:emmental", label: "Emmental", dishes: ["pizza-4-fromages"] },
    { key: "i:camembert", label: "Camembert", dishes: ["pizza-cremeuse"] },
    { key: "i:kiri", label: "Kiri", dishes: ["le-kiri"] },
    { key: "i:parmesan", label: "Parmesan", dishes: ["panuozzo-poulet-cesar", "salade-cesar"] },
    { key: "c:oeuf", label: "Œuf", dishes: ["le-43-authentique", "pizza-calzone"] },

    // Légumes et le reste
    { key: "i:salade", label: "Salade verte", sans: "salade", dishes: [...panuozzos, "salade-chevre", "salade-thon", "salade-cesar"] },
    { key: "i:tomates", label: "Tomates", dishes: ["le-bacon", "le-crispy", ...panuozzos, "salade-chevre", "salade-thon"] },
    {
      key: "c:oignons",
      label: "Oignons",
      dishes: ["le-43-authentique", "montagnard", ...panuozzos, "pizza-campagnarde", "pizza-kebab", "pizza-orientale", "pizza-nicoise", "pizza-burger", "pizza-flamme", "pizza-savoyarde", "pizza-cremeuse", "salade-cesar"],
    },
    { key: "i:oignons-rouges", label: "Oignons rouges", dishes: ["double-cheese", "le-spicy", "le-crispy", "chevre-miel", "le-kiri", "pizza-chicken-bbq", "pizza-saumon"] },
    { key: "c:champignons", label: "Champignons", dishes: ["pizza-regina", "pizza-campagnarde", "pizza-calzone"] },
    { key: "c:poivrons", label: "Poivrons", dishes: ["pizza-orientale"] },
    { key: "c:olives", label: "Olives", dishes: ["pizza-napolitaine", "pizza-nicoise"] },
    { key: "i:pommes-de-terre", label: "Pommes de terre (pizzas)", sans: "pommes de terre", dishes: ["pizza-savoyarde", "pizza-raclette", "pizza-cremeuse"] },
    { key: "i:cornichons", label: "Cornichons", dishes: ["le-43-authentique", "le-bacon"] },
    { key: "c:jalapenos", label: "Jalapeños", dishes: ["le-spicy"] },
    { key: "i:capres", label: "Câpres", dishes: ["pizza-napolitaine"] },
    { key: "i:mais", label: "Maïs", dishes: ["salade-thon"] },
    { key: "i:croutons", label: "Croûtons", dishes: ["salade-cesar"] },
    { key: "i:miel", label: "Miel", dishes: ["chevre-miel", "pizza-chevre-miel", "pizza-chevre-creme", "salade-chevre"] },
    { key: "i:noix", label: "Noix", dishes: ["pizza-chevre-miel", "pizza-chevre-creme", "salade-chevre"] },
    { key: "i:basilic", label: "Basilic", dishes: ["pizza-margherita"] },
    { key: "i:origan", label: "Origan", dishes: ["pizza-margherita", "pizza-napolitaine", "pizza-nicoise"] },
    { key: "i:aneth", label: "Aneth", dishes: ["pizza-saumon"] },

    // Sauces des recettes
    { key: "c:le43", label: "Sauce Le 43 (maison)", sans: "sauce Le 43", sauce: true, dishes: ["le-43-authentique"] },
    { key: "c:burger", label: "Sauce burger", sauce: true, dishes: ["le-bacon", "petit-cheese", "pizza-burger"] },
    { key: "c:bbq", label: "Barbecue", sans: "sauce barbecue", sauce: true, dishes: ["pizza-chicken-bbq"] },
    { key: "i:ketchup", label: "Ketchup", sauce: true, dishes: ["double-cheese"] },
    { key: "i:mayonnaise", label: "Mayonnaise", sauce: true, dishes: ["double-cheese"] },
    { key: "i:sauce-spicy", label: "Sauce spicy", sauce: true, dishes: ["le-spicy"] },
    { key: "i:sauce-deluxe", label: "Sauce deluxe", sauce: true, dishes: ["le-crispy"] },
    { key: "i:sauce-fromagere", label: "Sauce fromagère", sauce: true, dishes: ["le-kiri"] },
    { key: "i:sauce-cesar", label: "Sauce César", sauce: true, dishes: ["panuozzo-poulet-cesar", "salade-cesar"] },
    { key: "i:sauce-blanche", label: "Sauce blanche", sauce: true, dishes: ["pizza-kebab"] },
    { key: "i:sauce-miel", label: "Sauce miel", sauce: true, dishes: ["salade-chevre"] },
    { key: "i:sauce-cocktail", label: "Sauce cocktail", sauce: true, dishes: ["salade-thon"] },
  ];
}
