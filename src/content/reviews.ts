/**
 * Avis Google affichés sur la page d'accueil (3 rangées qui défilent).
 *
 * ⚠️ Les avis ci-dessous sont des EXEMPLES (sample: true) pour la mise en page.
 *    Les éléments `sample: true` ne sont JAMAIS affichés sur le site : tant qu'il
 *    n'y a aucun vrai avis, la section montre seulement un lien vers la fiche Google.
 *    → Copier ici de VRAIS avis Google (prénom + initiale, texte, note, date
 *      approximative), sans `sample`, et ils apparaîtront automatiquement.
 *
 * Photos d'avis : déposer les photos postées par les clients dans
 * /public/images/avis/ et les référencer dans `reviewPhotos`.
 */

export type Review = {
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  date: string; // texte libre, ex. "il y a 2 semaines"
  text: string;
  avatarColor?: string;
  sample?: boolean;
};

export type ReviewPhoto = {
  src?: string; // ex. "/images/avis/burger-yanis.webp"
  caption: string;
  author: string;
  illustration: "burger" | "pizza" | "panuozzo" | "dessert" | "fries" | "drink";
  sample?: boolean;
};

export const reviewsRowA: Review[] = [
  { author: "Client Google", rating: 5, date: "il y a 1 semaine", text: "Le smash est parfait, croûte bien caramélisée et la sauce maison… on revient chaque semaine.", sample: true },
  { author: "Client Google", rating: 5, date: "il y a 3 semaines", text: "Meilleur burger halal du coin. Accueil top et c'est prêt rapidement.", sample: true },
  { author: "Client Google", rating: 5, date: "il y a 1 mois", text: "Le 43 burger avec l'œuf au plat, une dinguerie. Les frites sont bien croustillantes.", sample: true },
  { author: "Client Google", rating: 5, date: "il y a 2 mois", text: "Le panuozzo poulet est incroyable, la pâte est faite maison et ça se sent.", sample: true },
  { author: "Client Google", rating: 4, date: "il y a 2 mois", text: "Très bon rapport qualité-prix, grosses portions. Un peu d'attente le samedi soir mais ça vaut le coup.", sample: true },
  { author: "Client Google", rating: 5, date: "il y a 3 mois", text: "Propre, rapide, et les pizzas sont généreuses. Le parking juste à côté c'est pratique.", sample: true },
];

export const reviewsRowB: Review[] = [
  { author: "Client Google", rating: 5, date: "il y a 5 jours", text: "Enfin des vrais smash burgers à Jarville ! Viande juteuse, pain brioché moelleux.", sample: true },
  { author: "Client Google", rating: 5, date: "il y a 2 semaines", text: "Équipe super sympa, la commande à emporter était prête pile à l'heure.", sample: true },
  { author: "Client Google", rating: 5, date: "il y a 1 mois", text: "La pizza kebab est une tuerie. Tout est halal, on peut venir en famille sans se poser de question.", sample: true },
  { author: "Client Google", rating: 5, date: "il y a 1 mois", text: "Le Spicy pique ce qu'il faut. Je recommande à 100 %.", sample: true },
  { author: "Client Google", rating: 4, date: "il y a 2 mois", text: "Très bon, le Chèvre Miel est original. Je reviendrai tester les desserts.", sample: true },
  { author: "Client Google", rating: 5, date: "il y a 4 mois", text: "Le meilleur fast-food du secteur Nancy sud, sans hésiter.", sample: true },
];

export const reviewPhotos: ReviewPhoto[] = [
  { caption: "Le 43 burger", author: "Photo client", illustration: "burger", sample: true },
  { caption: "Pizza Kebab", author: "Photo client", illustration: "pizza", sample: true },
  { caption: "Panuozzo poulet", author: "Photo client", illustration: "panuozzo", sample: true },
  { caption: "Double cheeseburger + frites", author: "Photo client", illustration: "fries", sample: true },
  { caption: "Fondant au chocolat", author: "Photo client", illustration: "dessert", sample: true },
  { caption: "Le Spicy", author: "Photo client", illustration: "burger", sample: true },
  { caption: "Regina", author: "Photo client", illustration: "pizza", sample: true },
];
