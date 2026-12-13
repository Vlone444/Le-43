# Le 43 — site & commande en ligne

Site du **Le 43**, fast-food halal à Jarville-la-Malgrange : smash burgers, panuozzo, pizzas, desserts.
Direction artistique néon sur fond sombre, défilement avec inertie, commande à emporter payée en ligne
via **SumUp**, et écran cuisine qui sonne à chaque nouvelle commande.

![Accueil](docs/apercu/1-accueil-hero.jpg)

| Avis (3 rangées à lancer) | Nous trouver | La carte | Écran cuisine |
| --- | --- | --- | --- |
| ![](docs/apercu/2-avis.jpg) | ![](docs/apercu/3-nous-trouver.jpg) | ![](docs/apercu/4-la-carte.jpg) | ![](docs/apercu/5-ecran-cuisine.jpg) |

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
| `/` | Préchargement couronne → héros burger + couronne néon → la carte en bref → signature → avis Google (3 rangées) → où nous trouver (parking) → appel à commander |
| `/commander` | La carte par catégories, fiche produit avec options (formule menu, boisson, suppléments, sauce), panier |
| `/commander/paiement` | Coordonnées, heure de retrait (dès que possible ou créneau), paiement SumUp |
| `/commande/[id]` | Suivi de la commande en direct (reçue → en préparation → prête) |
| `/cuisine` | Écran cuisine protégé par code : alarme, tickets, impression |
| `/mentions-legales`, `/cgv`, `/confidentialite` | Modèles à compléter |

## Ce qu'il reste à fournir ou confirmer

Tout est regroupé dans `src/content/` : le site se met à jour en modifiant ces fichiers, sans toucher au design.
Les valeurs provisoires sont marquées `À CONFIRMER` ou `À COMPLÉTER` dans le code.

- [ ] **Logo** et **vidéo de préchargement** : déposer dans `public/media/`, puis renseigner `site.media.logo` et `site.media.preloadVideo` dans `src/content/site.ts`. Sans vidéo, le préchargement dessine la couronne en néon.
- [ ] **Couleurs de la DA** : trois palettes sont prêtes dans `src/app/globals.css` (`braise` rouge-orange + jaune par défaut, `electrique` bleu + rouge, `nuit-doree` bleu + jaune). Pour les comparer : ajouter `?palette=electrique` ou `?palette=nuit-doree` à l'adresse. Changer les couleurs = modifier les variables `--neon-1`, `--neon-2`, `--neon-3`.
- [ ] **Photos des produits** (celles d'Uber Eats, fournies par le restaurant) : déposer dans `public/images/menu/<id-produit>.webp`, puis ajouter `image: "/images/menu/<id-produit>.webp"` au produit dans `src/content/menu.ts`. Sans photo, une illustration néon s'affiche.
- [ ] **Burger du héros** (photo détourée en PNG/WebP transparent) : `site.media.heroBurger`. Sans photo, le burger dessiné est utilisé.
- [ ] **Carte** : prix, compositions et desserts réels dans `src/content/menu.ts` (les produits `toConfirm: true` sont à vérifier).
- [ ] **Avis Google** : copier les vrais avis les plus pertinents dans `src/content/reviews.ts` (auteur, note, texte, date, photos). Les avis actuels sont des exemples, signalés par une pastille « Exemple » sur le site.
- [ ] **Note Google** (affichée 4,8), **horaires**, **téléphone**, **réseaux sociaux** et **parking** (nom, distance) dans `src/content/site.ts`.
- [ ] **Mentions légales, CGV, confidentialité** : remplacer les `[crochets]` (raison sociale, SIRET, hébergeur…).

## Paiement SumUp

Le site utilise l'API Online Payments de SumUp : le serveur crée un *checkout*, le client paie dans le
widget carte SumUp intégré à la page, puis le serveur **vérifie le paiement auprès de SumUp** avant de
valider la commande (le prix est toujours recalculé côté serveur à partir de la carte).

1. Dans le tableau de bord SumUp : créer une clé API secrète (`sup_sk_…`) et relever le code marchand.
2. Renseigner `SUMUP_API_KEY` et `SUMUP_MERCHANT_CODE` dans les variables d'environnement.
3. Renseigner `PUBLIC_BASE_URL` avec l'adresse publique **en https** du site : SumUp y envoie ses notifications (`/api/sumup/webhook`) et y redirige le client après une validation 3-D Secure.

Dès que les deux clés sont présentes, le mode simulation se désactive tout seul.

> À savoir : l'API publique de SumUp ne permet pas, à notre connaissance, d'envoyer une commande web vers
> le terminal de caisse ou son imprimante. Les commandes arrivent donc sur l'**écran cuisine** ci-dessous,
> qui sonne et imprime le ticket. Les paiements apparaissent bien dans le même compte SumUp que la caisse.

## Écran cuisine

1. Ouvrir `/cuisine` sur une tablette ou un PC en cuisine, saisir le code (`KITCHEN_PIN`).
2. Toucher l'écran une fois pour **activer le son** (les navigateurs l'exigent).
3. À chaque commande payée : alarme répétée toutes les 3,5 s et écran qui clignote jusqu'à ce que quelqu'un appuie sur **Accepter**. Ensuite : **Prête** (le client le voit sur son suivi) puis **Récupérée**. **Annuler** reste possible (le remboursement se fait depuis SumUp).
4. Boutons « Son / Muet » et « Tester l'alarme », bouton d'impression par ticket, notifications du navigateur, écran maintenu allumé.

**Impression automatique** sur imprimante ticket 80 mm : brancher l'imprimante au PC de la cuisine
comme imprimante par défaut, activer « 🖨 Auto » sur l'écran cuisine, et lancer Chrome ainsi
pour qu'il imprime sans boîte de dialogue :

```bash
google-chrome --kiosk-printing --app=https://votre-domaine.fr/cuisine
```

Pour un son d'alarme personnalisé, on peut passer un fichier audio à `OrderAlarm` (`src/lib/alarm.ts`).

## Mise en ligne

- **Hébergement Node avec disque** (VPS, Render, Railway, Fly.io…) : `npm run build` puis `npm start`. Les commandes sont enregistrées dans `DATA_DIR/orders.json` (conservées 60 jours).
- **Vercel ou autre hébergement sans disque** : le fichier ne persiste pas. Remplacer le stockage par une base (Postgres, Supabase…) en implémentant l'interface `OrderStore` de `src/lib/orders/store.ts`.
- Variables obligatoires en production : `PUBLIC_BASE_URL`, `SUMUP_API_KEY`, `SUMUP_MERCHANT_CODE`, `KITCHEN_PIN`, `KITCHEN_SESSION_SECRET` (chaîne aléatoire longue, par exemple `openssl rand -hex 32`).

## Technique

- Next.js 16 (App Router), React 19, TypeScript, CSS Modules.
- Défilement avec inertie : Lenis, synchronisé avec GSAP ScrollTrigger.
- Traits néon qui suivent le défilement : `src/components/neon/NeonTrail.tsx` (points d'ancrage `data-trail` dans les sections).
- Rangées d'avis à attraper et lancer : `src/components/home/MarqueeRow.tsx`.
- Préférence « mouvement réduit » respectée (animations coupées).
- Thème clair préparé dans `globals.css` (`[data-theme="light"]`), pas encore activé.

```
src/
  app/             pages et routes API (orders, sumup, kitchen)
  components/      home, order, cart, kitchen, layout, neon, legal
  content/         site.ts, menu.ts, reviews.ts  ← contenu à éditer
  lib/             prix, horaires (Europe/Paris), SumUp, commandes, alarme, ticket
```
