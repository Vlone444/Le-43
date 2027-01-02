# Le 43 — site & commande en ligne

Site du **Le 43**, fast-food halal à Jarville-la-Malgrange : smash burgers, panuozzo, pizzas, salades, accompagnements, desserts et boissons.
DA officielle « néon glacé × chaleur des flammes » sur fond noir charbon, logo et couronne du 43,
vidéo de préchargement, défilement avec inertie, commande à emporter payée en ligne via **SumUp**,
et écran cuisine qui sonne à chaque nouvelle commande. Le hero (principe beevrac.fr) aligne PIZZA / BURGER /
PANUOZZO, chaque mot répété 7 fois (centre en plein, le reste en contour) ; au scroll les lignes glissent
en sens alternés, les produits flottent en parallaxe, « C'est royal » en script orange. Un tube néon jaune-orangé
part du hero puis se dessine au fil du scroll, avec des boucles, derrière les textes.

![Accueil](docs/apercu/1-accueil-hero.jpg)

| Préchargement | Bandeau | Manifeste | Nos signatures |
| --- | --- | --- | --- |
| ![](docs/apercu/0-prechargement.jpg) | ![](docs/apercu/9-banderole.jpg) | ![](docs/apercu/7-manifeste.jpg) | ![](docs/apercu/8-carte-accueil.jpg) |
| **Avis (3 rangées à lancer)** | **Nous trouver** | **Footer flammes** | **Mobile** |
| ![](docs/apercu/2-avis.jpg) | ![](docs/apercu/3-nous-trouver.jpg) | ![](docs/apercu/12-footer.jpg) | ![](docs/apercu/6-mobile-accueil.jpg) |
| **La carte** | **Écran cuisine** | **Footer mobile** | |
| ![](docs/apercu/4-la-carte.jpg) | ![](docs/apercu/5-ecran-cuisine.jpg) | ![](docs/apercu/13-mobile-footer.jpg) | |

---

## Démarrer

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Le site tourne sur http://localhost:3000. Sans clés SumUp, le paiement est en **mode simulation** :
un bouton « Payer … (simulation) » remplace la carte bancaire, ce qui permet de tester tout le parcours jusqu'à l'alarme en cuisine.

Autres commandes : `npm run build` (build de production), `npm start` (serveur de production),
`npm run typecheck` (vérification TypeScript).

## Pages

| Adresse | Contenu |
| --- | --- |
| `/` | Préchargement couronne → hero (PIZZA / BURGER / PANUOZZO qui glissent au scroll, « C'est royal », bouton « Voir la carte » avec le macaron « 100 % halal » en néon) → bandeau → manifeste (« Notre histoire », ancre `#notre-histoire`) → nos signatures (cartes claires épurées : nom, début des ingrédients, photo, prix en bas à gauche et bouton « Acheter » ; sur téléphone, une grande carte à la fois qu'on fait défiler sur le côté) → avis Google (3 rangées) → « Le 43, c'est ici » (carte Google Maps chargée seulement après un clic sur « Afficher la carte », car Google dépose des cookies ; choix mémorisé ; lien « Ouvrir dans Google Maps » ; carte zoomée sur le restaurant et le parking, photo de la devanture avec « S'y rendre », bulle parking avec son adresse et Google Maps) → footer |
| `/contact` | Adresse et itinéraire, commande (sur place, Uber Eats, Deliveroo), horaires ; téléphone et réseaux affichés dès qu'ils sont renseignés dans `site.ts` |
| `/commander` | Toute la carte sur une seule page : titre « La carte », sous-titre « Envie d'être livré ? » avec les boutons Uber Eats et Deliveroo (logos simple-icons, CC0, `src/components/neon/DeliveryLogos.tsx`), « En vedette » (les articles mis en avant sur Uber Eats, même ordre, avec les 3 plus aimés ; les menus ouvrent le burger avec la formule menu cochée, `FEATURED` dans `menu.ts`), puis vignettes de catégories collées sous l'en-tête et une section par catégorie (`smash-burgers`, `panuozzo`, `pizzas`, `salades`, `accompagnements-desserts`, `boissons`, liens `/commander#<catégorie>`). Sous-titres par `section` ; pour les pizzas (`sideBySide`), base tomate à gauche et base crème fraîche à droite. « En vedette » se fait glisser à la souris (avec élan) sur ordinateur. Sur ordinateur, quand la barre du haut s'efface, les vignettes de catégories se collent tout en haut (pas de boutons flottants sur cette page) et le panier devient une pastille en bas à droite. Cartes claires (grande photo détourée, nom, prix, bouton +) ; fiche produit avec description et options (formule menu au prix de chaque menu, boisson 33 cl, suppléments, sauce), panier. Le bouton + ajoute directement un produit sans option, sinon ouvre la fiche. `?produit=<id>` ouvre la fiche, `&formule=menu` coche le menu. Les anciennes adresses `/commander/<catégorie>` renvoient vers la section |
| `/commander/paiement` | Coordonnées, heure de retrait (dès que possible ou créneau), paiement SumUp |
| `/commande/[id]` | Commande reçue + suivi en direct (reçue → en préparation → prête), en style clair comme le panier |
| `/cuisine` | Dashboard protégé par code (lien « Dashboard » en bas du site) : commandes, alarme, impression, annulation avec remboursement (les actions rares sont dans le menu « ⋯ » du ticket) |
| `/cuisine/stock` | Dashboard : un interrupteur par produit, boisson, sauce, marinade et supplément |
| `/cuisine/historique` | Dashboard : commandes et total encaissé jour par jour (60 jours), remboursements |
| `/cuisine/reglages` | Dashboard : jours de fermeture exceptionnelle, son, impression automatique, notifications, déconnexion |
| `/cuisine/diagnostic` | Dashboard : état de SumUp, des alertes et du stockage, essais, et tout en bas la pause des commandes |
| `/mentions-legales`, `/cgv`, `/confidentialite` | Modèles à compléter |

## Ce qu'il reste à fournir ou confirmer

Tout est regroupé dans `src/content/` : le site se met à jour en modifiant ces fichiers, sans toucher au design.
Les valeurs provisoires sont marquées `À CONFIRMER` ou `À COMPLÉTER` dans le code.

**Commande et horaires** : `site.ordering.enforceHours` est activé. « Dès que possible » n'est proposé que quand le restaurant est ouvert, et les créneaux ne tombent que pendant les horaires (`site.hours`). Quand c'est fermé, le client peut programmer sa commande pour la prochaine ouverture (ce soir ou demain). Le serveur refuse aussi toute heure de retrait hors créneau.

- [ ] **Sceau « 100 % halal »** (section « Nos signatures ») : `public/brand/halal-100.webp`, détouré depuis l'image fournie. Vérifier la licence de l'image d'origine (banque d'images) ou la remplacer par un fichier du même nom.
- [x] **Logo**, **logo rond**, **vidéo de préchargement** et **fond du footer** : intégrés depuis les fichiers envoyés (versions optimisées dans `public/brand/` et `public/media/`, réglages dans `site.media` de `src/content/site.ts`).
- [x] **Couleurs de la DA** : palette officielle (palette.png) dans `src/app/globals.css` : noir charbon, bleu électrique profond `#09225d`, bleu néon givré `#9be7ff`, blanc néon `#f4f2ea`, rouge orangé néon `#ff4b32` (boutons), orange néon `#ff8a00` (couronne, icônes), rouge braise `#bd442e`, orange feu `#ea7622`, jaune flamme `#ffc02e` (détails). Changer une couleur = changer une variable. Les anciennes palettes restent testables avec `?palette=braise`, `?palette=electrique` ou `?palette=nuit-doree`, et `?palette=le43` revient à l'officielle.
- [ ] **Photos des produits** : déposer dans `public/images/menu/<id-produit>.webp`, puis ajouter l'id à `PHOTOS` (photo avec fond) ou `CUTOUT_PHOTOS` (photo détourée) dans `src/content/menu.ts`. Déjà en place : burgers, panuozzo, pizzas, salades, frites, desserts, eau, Red Bull, et 13 canettes détourées (`public/images/menu/boissons/<id>.webp`, montrées quand on choisit la boisson). Encore sans photo (icône néon) : frites Cheddar, snacking (mozzarella sticks, tenders, wings, onion rings, nuggets, box mixte), tarte Daim, canettes Oasis pomme cassis, Oasis tea pêche et Canada Dry.
- [ ] **Photos du hero** : burger, pizza et panuozzo détourés depuis les visuels fournis (`public/media/hero-burger.webp`, `hero-pizza.webp`, `hero-panuozzo.webp`). Pour en changer, remplacer ces fichiers par des photos détourées (fond transparent) du même nom.
- [ ] **Texte du manifeste** (« On écrase nos steaks… ») : provisoire, dans `src/components/home/Manifesto.tsx`.
- [ ] **Nos signatures** : les 4 produits mis en avant sur l'accueil sont dans `SIGNATURE_IDS` (`src/content/menu.ts`).
- [x] **Carte** : noms, compositions et prix repris des écrans du magasin (photos du comptoir, déc. 2026) dans `src/content/menu.ts`. Restent à confirmer : le Tiramisu (« selon arrivage » en magasin, masqué par `unavailable` tant qu'il n'est pas en stock), les conditions du menu étudiant (9 €, panuozzo au choix + frites + boisson), et le doublon « Le Merguez » sur l'écran des panuzzos.
- [x] **Avis Google** : 16 vrais avis de la fiche (déc. 2026) dans `src/content/reviews.ts`, en 2 rangées. Note réelle 4,9 · 110 avis dans `site.google`. À mettre à jour de temps en temps. Les éléments `sample: true` ne sont jamais affichés.
- [x] **Photos d'avis** : 8 photos clients (rangée du milieu, défilement inversé), recadrées en carré 560 px et compressées en WebP dans `public/images/avis/` (2,1 Mo → 340 Ko). Pour en ajouter : même format, puis une ligne dans `reviewPhotos` (`src/content/reviews.ts`).
- [x] **Horaires** (fiche Google) : mardi → samedi 12h–14h et 19h–2h, dimanche 19h–2h, lundi fermé.
- [ ] **Téléphone**, **e-mail** (`site.email`), **réseaux sociaux** et **parking** (nom, distance) dans `src/content/site.ts`.
- [ ] **Mentions légales, CGV, confidentialité** : remplir `site.legal` (forme juridique et capital, SIRET, directeur de la publication, délai de retrait) et `site.email` dans `src/content/site.ts` ; les pages affichent « en cours de mise à jour » tant que c'est vide. L'hébergeur (Vercel) est déjà renseigné.

## Paiement SumUp

Le site utilise l'API Online Payments de SumUp : le serveur crée un *checkout*, le client paie dans le
page de paiement SumUp (carte, et Apple Pay / Google Pay si le compte y a droit), puis le serveur **vérifie le paiement auprès de SumUp** avant de
valider la commande (le prix est toujours recalculé côté serveur à partir de la carte).

1. Dans le tableau de bord SumUp : créer une clé API secrète (`sup_sk_…`) et relever le code marchand.
2. Renseigner `SUMUP_API_KEY` dans les variables d'environnement (`SUMUP_MERCHANT_CODE` est facultatif : sans lui, le code marchand est lu automatiquement avec la clé).
3. Renseigner `PUBLIC_BASE_URL` avec l'adresse publique **en https** du site : SumUp y envoie ses notifications (`/api/sumup/webhook`) et y redirige le client après une validation 3-D Secure.

Dès que les deux clés sont présentes, le mode simulation se désactive tout seul.

> À savoir : l'API publique de SumUp ne permet pas, à notre connaissance, d'envoyer une commande web vers
> le terminal de caisse ou son imprimante. Les commandes arrivent donc sur l'**écran cuisine** ci-dessous,
> qui sonne et imprime le ticket. Les paiements apparaissent bien dans le même compte SumUp que la caisse.

## Dashboard (écran cuisine)

1. Ouvrir `/cuisine` sur une tablette ou un PC en cuisine, saisir le code (`KITCHEN_PIN`).
2. Toucher l'écran une fois pour **activer le son** (les navigateurs l'exigent).
3. À chaque commande payée : alarme répétée toutes les 3,5 s et bandeau « Nouvelle commande », jusqu'à ce que quelqu'un appuie sur **Accepter**. Ensuite : **Prête** (le client le voit sur son suivi) puis **Récupérée**. **Annuler** reste possible jusqu'à la remise et rembourse le client par SumUp.
4. L'alarme sonne aussi depuis les autres onglets. Cloche en haut à droite pour couper le son, bouton d'impression par ticket, notifications du navigateur, écran maintenu allumé.

**Pause, fermetures, ruptures** (`src/lib/shop/`) : enregistrées dans la table D1 `shop_settings` (`.data/shop.json` en local), lues par le site sur `/api/shop` chaque minute
et revérifiées par le serveur à chaque commande. Les liens entre produits (pas de frites = pas de menu ni de box mixte) sont dans `state.ts` (`CONTAINS`, `choiceProduct`).

**Annulation et remboursement** : l'annulation est enregistrée d'abord, puis le remboursement total est demandé à SumUp (`refundCheckout`). L'état du paiement est relu avant et après :
une réponse perdue n'est jamais rejouée à l'aveugle. Si SumUp refuse, la commande reste signalée « à rembourser » jusqu'à un nouvel essai ou « Déjà remboursé dans SumUp ».
`SUMUP_API_URL` permet de tester avec un faux serveur SumUp. Une journée de service va jusqu'à 5 h du matin (`serviceDay`), pour les numéros comme pour l'historique.

**Impression sur iPhone et iPad** : le bouton « Imprimer » ouvre le menu de partage avec le ticket en PDF (`src/lib/ticket-pdf.ts`), où se trouve « Imprimer ». Apple n'autorise ni l'impression d'un cadre caché, ni l'impression automatique.

**Impression automatique** sur imprimante ticket 80 mm : brancher l'imprimante au PC de la cuisine
comme imprimante par défaut, activer « Impression automatique » dans les Réglages du dashboard, et lancer Chrome ainsi
pour qu'il imprime sans boîte de dialogue :

```bash
google-chrome --kiosk-printing --app=https://votre-domaine.fr/cuisine
```

Pour un son d'alarme personnalisé, on peut passer un fichier audio à `OrderAlarm` (`src/lib/alarm.ts`).

## Mise en ligne

### Version de test actuelle : Vercel

- Adresse : **https://le-43.vercel.app** (projet Vercel `le-43`, fonctions en région Paris `cdg1`).
- Construite depuis la branche `claude/cool-ride-hhqme5`. Le projet ignore les autres branches (réglage « Ignored Build Step »), donc un envoi de photos sur `main` ne casse rien.
- `SITE_NOINDEX=1` : la version de test n'est pas indexée par Google. À retirer au vrai lancement.
- Paiement en **mode simulation** (pas de clés SumUp).
- **Commandes et écran cuisine : provisoires.** Les commandes sont stockées dans `/tmp`, qui n'est pas partagé entre les serveurs de Vercel et s'efface. L'écran cuisine reste verrouillé tant que `KITCHEN_PIN` et `KITCHEN_SESSION_SECRET` ne sont pas définis. Tout ça sera branché avec Supabase.
- Le plan Vercel gratuit (Hobby) est réservé aux usages non commerciaux. Pour le vrai lancement avec commandes payantes, passer en Pro ou changer d'hébergeur.

### Cloudflare (Workers, adaptateur OpenNext)

Le site peut tourner sur Cloudflare Workers grâce à `@opennextjs/cloudflare` (`wrangler.jsonc`, `open-next.config.ts`). Les commandes y sont stockées dans une base **D1** (`le-43-commandes`, liaison `DB`), créée automatiquement au premier déploiement ; les tables sont créées au premier appel (même schéma que `migrations/0001_orders.sql`). Les numéros de ticket du jour sont protégés contre les doublons.

Réglages du projet dans Cloudflare (Workers Builds, dépôt GitHub relié) :

- **Nom du Worker** : `le-43` (doit être le même que `name` dans `wrangler.jsonc`).
- **Branche** : `main` (le site y a été fusionné).
- **Commande de build** : `npx opennextjs-cloudflare build`
- **Commande de déploiement** : `npx opennextjs-cloudflare deploy` (et pas `npx wrangler deploy`, qui n'installe pas le cache des pages statiques).
- **Variables de build** : `SITE_NOINDEX=1` tant que c'est une version de test. L'adresse du site vient de `site.url` (`src/content/site.ts`) ; `PUBLIC_BASE_URL` la remplace si elle est définie.
- **Base D1** : `le-43-commandes` (Europe de l'Ouest), identifiant fixé dans `wrangler.jsonc`. Le jeton des builds Cloudflare n'a pas besoin de l'accès D1.
- **Secrets du Worker** (Réglages › Variables et secrets) : `SUMUP_API_KEY`, `KITCHEN_PIN`, `KITCHEN_SESSION_SECRET` (et `SUMUP_MERCHANT_CODE` si on veut le fixer à la main, `BREVO_API_KEY` et `MAIL_FROM` pour les mails aux clients, `NTFY_TOPIC` en alerte de secours), quand ils seront prêts.

En local : `npm run cf:preview` (construit puis lance le site comme sur Cloudflare, avec une base D1 locale) ; `npm run cf:deploy` pour déployer depuis un poste connecté à Cloudflare.

### Options

- **Hébergement Node avec disque** (VPS, Render, Railway, Fly.io…) : `npm run build` puis `npm start`. Les commandes sont enregistrées dans `DATA_DIR/orders.json` (conservées 60 jours).
- **Vercel ou autre hébergement sans disque** : le fichier ne persiste pas. Remplacer le stockage par une base (Postgres, Supabase…) en implémentant l'interface `OrderStore` de `src/lib/orders/store.ts`.
- Variables obligatoires en production : `PUBLIC_BASE_URL`, `SUMUP_API_KEY`, `KITCHEN_PIN`, `KITCHEN_SESSION_SECRET` (chaîne aléatoire longue, par exemple `openssl rand -hex 32`).

## Technique

- Next.js 16 (App Router), React 19, TypeScript, CSS Modules.
- Défilement avec inertie : Lenis, synchronisé avec GSAP ScrollTrigger.
- Sur ordinateur, la barre s'efface après 160 px de scroll et laisse un bouton menu orange flottant (façon beevrac) qui ouvre un menu plein écran (liens + panneau Open/Closed, horaires, adresse).
- Hero : produits en parallaxe à la souris (propriété CSS `translate`, cumulée avec le parallaxe au scroll de GSAP), traits rouges, « C'est royal » et macaron halal néon (`public/brand/halal-neon.webp`, à gauche du bouton) sur le même cycle de 9 s mais décalés : les rouges ensemble (`--buzz-start`), « C'est royal » seul (`--buzz-script`), le halal seul (`--buzz-halal`).
- Page « Infos pratiques » (`src/app/(site)/infos-pratiques/page.tsx`), en couleurs neutres (boutons gris/blanc, sans néon) : livraison (Uber Eats, Deliveroo, carte « Par téléphone » affichée seulement si `site.phone` est rempli), FAQ (constante `FAQ`, aussi publiée en données structurées FAQPage), adresse, parking, horaires, carte Google (après clic) et, tout en bas, les conditions en bref. Logos Google Maps, Waze, Uber Eats et Deliveroo dans `src/components/neon/DeliveryLogos.tsx`. Elle remplace le lien « Notre histoire » dans la navigation ; la section reste sur l'accueil.
- « Notre histoire » : chaque ligne du texte est coupée en son milieu par la vidéo (on lit la moitié gauche puis la moitié droite, ligne après ligne ; calcul automatique selon la largeur, empilé sur mobile).
- Vidéo : elle n'est jamais lue sur le site. « Notre histoire » montre la première image du reel de MYRA (@mysiam_, `public/media/histoire-myra-poster.webp`) avec son pseudo Instagram en surimpression ; la flèche ouvre le reel sur Instagram dans un nouvel onglet. Réglages dans `site.media.storyVideo` (`instagram`, `poster`, `credit`).
- Avant le paiement (page panier, bouton « Commander »), une feuille propose une boisson puis un dessert si le panier n'en contient pas (boisson d'un menu ou d'une formule pizza comprise) : `src/components/order/UpsellSheet.tsx`. « Non merci » passe à la suite.
- Section « Le 43, c'est ici » : photo de la devanture `public/media/devanture.webp` (`site.media.storefront`), parking `site.parking.address`, zoom de la carte dans `mapsEmbedUrl` (`z=18`).
- Barre de navigation : logo à gauche ; au centre « La carte » (clic : toute la carte ; survol ou clavier : menu déroulant compact avec les six catégories, chevron qui pivote, survol, clic ou clavier, Échap pour fermer), Nous trouver, Contact, Infos pratiques ; à droite le panneau Open / Closed (`public/brand/panneau-ouvert.webp`, `panneau-ferme.webp`, choisi selon les horaires à l'heure de Paris, pas un lien : détail en français au survol, au clic ou au toucher), le panier (seulement s'il contient quelque chose ou sur `/commander`) et le bouton « Se régaler ».
- Tube néon qui suit le défilement : `src/components/neon/NeonTrail.tsx`. Points de passage `data-trail` dans les sections (`left`, `right`, `center` ou `at`), boucle avec `data-trail-loop`, dessin immédiat jusqu'à `data-trail-min` (fin du hero). Il passe derrière les textes et les cartes.
- Grands mots du hero en Bowlby One (`--font-poster`), bandeau en Rubik Black (`--font-heavy`), titres du reste du site en Anton. Le glissement des lignes est un ScrollTrigger lissé par Lenis ; avec « mouvement réduit », rien ne glisse ni ne flotte.
- Rangées d'avis à attraper et lancer : `src/components/home/MarqueeRow.tsx`.
- Panier (`src/components/cart/CartDrawer.tsx`) : design clair et épuré, sans néon ; tiroir à droite sur ordinateur, feuille qui monte du bas sur mobile (on la ferme en la tirant vers le bas). Total, bouton « Continuer », « Paiement sécurisé par … » et logos des moyens de paiement, réglés dans `site.payment` (`provider`, `methods`). Sur la carte, l'alerte « … ajouté au panier » monte, redescend au bout de ~2 s, puis la bannière « Voir le panier » (icône panier dans une bulle) reprend sa place.
- Fiche produit guidée (`ProductModal.tsx`) : options numérotées (1, 2, 3…, cochées une fois remplies) ; après un choix unique (formule, boisson, sauce…), la fiche descend toute seule à l'étape suivante ; si on valide sans un choix obligatoire, elle y remonte et le surligne. La section « Non merci, sans… » se remplit toute seule avec les ingrédients du plat (`src/content/ingredients.ts`), sauf sa base (`sans: false`) et ce qui lui donne son nom ; en cuisine, les « Sans … » ressortent en rouge et en gras sur le ticket.
- « Commander sur [logo SumUp] » n'apparaît que sur le dernier bouton, celui qui ouvre SumUp ; avant, c'est « Continuer » (logo officiel du paquet `@sumup-oss/icons`, licence Apache-2.0, dans `PaymentLogos.tsx`).
- Panier final = étape 1 / 3 de `/commander/paiement` (`src/components/order/CartReview.tsx`) : options (formule, boisson, sauce…) et quantité modifiables directement dans des listes déroulantes, « Modifier » pour les suppléments (rouvre la fiche produit en mode « Enregistrer »), suppression en glissant vers la gauche ou avec la quantité 0, bandeau « Retrait au comptoir » rattaché aux articles, récapitulatif collé en bas (Total TVA incluse, bouton « Continuer → », indication de l'étape suivante, logos de paiement). Étape 2 : prénom, téléphone, heure de retrait, allergènes (réponse obligatoire, « Oui » ouvre une case à remplir), précision (`#infos` dans l'adresse, le bouton retour du navigateur ramène au panier) ; étape 3 : paiement. Les étapes 2 et 3 (`CheckoutFlow.tsx`) reprennent le même style clair : fiches blanches, champs clairs, bouton noir, récapitulatif à droite (en dessous sur mobile) avec logos de paiement.
- Préférence « mouvement réduit » respectée (animations coupées).
- Thème clair préparé dans `globals.css` (`[data-theme="light"]`), pas encore activé.
- Couronne néon du site : tracé relevé sur le logo officiel (`CrownPath` dans `src/components/neon/NeonIcons.tsx`).
- Intro vidéo de l'accueil (`Preloader`) : `intro-43.webm/.mp4`, déjà accélérée à l'encodage (2,4 s), affichée 2,5 s au maximum. Elle est lancée par un petit script en ligne pendant la lecture du HTML : elle ne dépend pas du chargement du site et ne démarre qu'une fois entièrement jouable (sa première image s'affiche en attendant). Elle se rejoue à chaque arrivée sur l'accueil, Ctrl+R compris, mais pas sur les autres pages ni en revenant sur l'accueil par un lien du site. Si elle n'est pas prête en 1,8 s ou ne peut pas être lue, l'intro est simplement passée.
- Formules : les **panuozzos** se prennent seuls ou « en menu » (frites maison + boisson 33 cl, +3,50 € comme sur la carte du magasin, constante `PANUOZZO_MENU_EXTRA` dans `menu.ts`). Les **pizzas** peuvent s'accompagner de 1, 2 ou 3 boissons 33 cl (2 € pièce, prix de la canette) : le nombre choisi ouvre autant de choix de boisson (`visibleWhen.choice` accepte une liste de choix).
- **Mise en service** (clés SumUp, code cuisine, test réel, caisse plus tard) : voir [docs/MISE-EN-SERVICE.md](docs/MISE-EN-SERVICE.md). La page `/cuisine/diagnostic` (une fois connecté à la cuisine) vérifie tout, y compris un test de connexion SumUp en lecture seule. Le code d'envoi vers une caisse ou une imprimante est prêt dans `src/lib/pos/` (désactivé par défaut).
- Fluidité : le néon qui suit le scroll calcule son tracé en JavaScript (l'ancienne méthode bloquait le téléphone plusieurs secondes au chargement). Le menu plein écran et la barre du haut sur mobile n'ont plus de flou d'arrière-plan, et les animations en boucle se mettent en pause hors de l'écran.
- Statut « Ouvert / Fermé » de l'en-tête calculé à l'heure de Paris depuis les horaires de `site.ts`.
- Fichiers d'origine envoyés (logo, vidéo, palette, footer, template) : à la racine du dépôt, tels qu'envoyés.

```
src/
  app/             pages et routes API (orders, sumup, kitchen)
  components/      home, order, cart, kitchen, layout, neon, legal
public/
  brand/           logo, logo rond, fonds du footer, sceau 100 % halal (optimisés)
  media/           vidéo de préchargement, photos détourées du hero
  images/menu/     photos des produits
  content/         site.ts, menu.ts, reviews.ts  ← contenu à éditer
  lib/             prix, horaires (Europe/Paris), SumUp, commandes, alarme, ticket
```
