/**
 * Avis Google affichés sur la page d'accueil (3 rangées qui défilent).
 *
 * Vrais avis de la fiche Google « Le 43 - Restaurant » (relevés en déc. 2026),
 * recopiés tels quels (texte éventuellement coupé à la fin d'une phrase).
 * Auteur : prénom + initiale du nom (ou pseudo Google). Date : mois de la visite.
 * Les éléments `sample: true` ne sont JAMAIS affichés sur le site.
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
  { author: "Elhoussine E.", rating: 5, date: "novembre 2026", text: "Excellent restaurant ! Accueil très chaleureux, personnel adorable et toujours à l’écoute. La nourriture est de très bonne qualité, les portions sont généreuses et les prix très corrects. Un rapport qualité/quantité/prix au top, 10/10 !" },
  { author: "Alizée D.", rating: 5, date: "juillet 2026", text: "Excellent fast-food ! Des burgers hyper goûteux avec de bons produits, et alors les frites maison... elles valent vraiment le détour ! Le tout avec un super rapport qualité-prix." },
  { author: "Mlle", rating: 5, date: "novembre 2026", text: "J’ai été agréablement surprise par cette belle découverte ! Le pain fait maison était excellent, tout comme les frites, délicieuses et également faites maison. La viande était parfaitement marinée, avec une saveur succulente en bouche." },
  { author: "Sabri L.", rating: 5, date: "septembre 2026", text: "Exceptionnel ! C’était vraiment très bon, la viande était fraîche (boucherie) et bien préparée. La cuisine est propre et ça se ressent dans la qualité des plats." },
  { author: "Lucie S.", rating: 5, date: "juin 2026", text: "Franchement, une dinguerie ! Les burgers étaient énormes, les frites bien croustillantes et les produits avaient vraiment du goût. Le service est rapide, l’équipe est super sympa et le restaurant est propre." },
  { author: "fayso", rating: 5, date: "novembre 2026", text: "Incroyable j’ai pris un panuzzo la pâte incroyable surtout le noix de veau ultra bon viande parfaitement assaisonné aussi le tandori franchement je recommande" },
  { author: "Georges", rating: 5, date: "juillet 2026", text: "Mon petit fils ma fait découvrir cette adresse. Je ne suis pas adepte des fast food, mais il faut avouer qu'ils font de la très bonne cuisine. Je recommande de vous y arrêter manger." },
  { author: "Jocelyne D.", rating: 4, date: "novembre 2026", text: "Accueil très chaleureux, Cuisine Maison: tout est frais et préparé devant vous! Service sympathique, ambiance conviviale ! Allez y vite ..." },
];

export const reviewsRowB: Review[] = [
  { author: "Stephyy", rating: 5, date: "août 2026", text: "Excellent snack ! Les sandwichs sont généreux et délicieux, les salades sont fraîches, les frites maison sont un vrai régal et les smash burgers sont tout simplement incroyables : viande bien saisie, pain moelleux et ingrédients de qualité." },
  { author: "Inès", rating: 5, date: "novembre 2026", text: "Très belle expérience au 43 à Jarville ! Un grand merci à Quentin, le patron, qui a été particulièrement gentil, accueillant et professionnel. L’accueil était au top, avec beaucoup de sympathie." },
  { author: "Brenda D.", rating: 5, date: "août 2026", text: "Franchement une très belle découverte ! Les pizzas sont excellentes, bien garnies, pâte au top et surtout beaucoup de goût. On s’est régalés ! Je recommande à 100%" },
  { author: "Ami N.", rating: 5, date: "juin 2026", text: "Nous sommes venus en famille avec nos enfants et nous avons passé un excellent moment. L’accueil a été chaleureux. Les repas étaient excellents, le pain maison était vraiment délicieux et de très bonne qualité." },
  { author: "K", rating: 4, date: "novembre 2026", text: "Les sandwichs proposés dans une pâte à pizza maison sont bons et originaux. Les produits sont frais et l'accueil faite par le patron est très agréable." },
  { author: "Eren", rating: 5, date: "octobre 2026", text: "Très bon snack, les plats sont vraiment bons et les prix sont très abordables. J’ai été très bien accueilli, avec un service agréable et chaleureux. Je recommande, surtout pour manger bon sans se ruiner ! 😋" },
  { author: "Hicham T.", rating: 5, date: "juillet 2026", text: "Sandwichs au top, généreux et vraiment délicieux ! Le service est rapide, l’accueil est chaleureux et l’équipe est très professionnelle. Une excellente adresse que je recommande sans hésiter. PS : signé le chauffeur de bus 😉" },
  { author: "Christine B.", rating: 5, date: "août 2026", text: "Très bon fast-food, très bon accueil , agréable, que ce soit les sandwichs, les pizzas et autre la quantité et la qualité sont là je recommande fortement" },
];

/** Photos postées par les clients (compressées en carré 560 px, WebP, dans /public/images/avis/). */
export const reviewPhotos: ReviewPhoto[] = [
  { src: "/images/avis/04-smash-burger.webp", caption: "Smash burger", author: "Photo client", illustration: "burger" },
  { src: "/images/avis/02-panuzzo.webp", caption: "Panuozzo & frites", author: "Photo client", illustration: "panuozzo" },
  { src: "/images/avis/03-pizza.webp", caption: "Pizza maison", author: "Photo client", illustration: "pizza" },
  { src: "/images/avis/01-salade-panuzzo.webp", caption: "Panuozzo & salade burrata", author: "Photo client", illustration: "panuozzo" },
  { src: "/images/avis/08-burger-frites.webp", caption: "Burger & frites maison", author: "Photo client", illustration: "fries" },
  { src: "/images/avis/06-dessert.webp", caption: "Fondant au chocolat", author: "Photo client", illustration: "dessert" },
  { src: "/images/avis/05-salade.webp", caption: "Salade burrata & panuozzo", author: "Photo client", illustration: "panuozzo" },
  { src: "/images/avis/07-pizza-dessert-chocolat.webp", caption: "Pizza au chocolat", author: "Photo client", illustration: "dessert" },
];
