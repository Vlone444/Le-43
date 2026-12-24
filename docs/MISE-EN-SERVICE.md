# Mise en service : SumUp, cuisine et caisse

À faire une seule fois, en magasin, avec le patron. Compter 20 minutes.

> ⚠️ Ne jamais envoyer une clé par message, e-mail ou chat : elle se saisit uniquement dans Cloudflare (étape 2).

## 1. Ce qu'il faut récupérer

| Quoi | Où le trouver | Nom du secret |
|---|---|---|
| **Clé API SumUp** (commence par `sup_sk_`) | Compte SumUp sur ordinateur → *Développeurs* → *Clés API* → créer une clé secrète | `SUMUP_API_KEY` |
| **Code marchand** (ex. `MH4H92C7`) — *facultatif* : si le secret n'est pas défini, le site le lit tout seul auprès de SumUp avec la clé API | Compte SumUp → *Profil* | `SUMUP_MERCHANT_CODE` |
| **Code d'accès de la cuisine** (au moins 4 chiffres, au choix) | À inventer et à donner à l'équipe | `KITCHEN_PIN` |
| **Secret de session** (32 caractères au hasard, personne ne le retient) | Générer, par exemple avec `openssl rand -hex 32` | `KITCHEN_SESSION_SECRET` |

Les **paiements en ligne** doivent être activés sur le compte SumUp. Si la section *Clés API* n'apparaît pas, demander l'activation au support SumUp.

## 2. Saisir les secrets dans Cloudflare

1. Tableau de bord Cloudflare → *Workers & Pages* → **le-43** → *Settings* → *Variables and Secrets*.
2. *Add* → type **Secret** (pas *Text*) → nom exact → valeur → recommencer pour les quatre.
3. Cliquer *Deploy*.

Mettre **les quatre en même temps** : tant que la cuisine n'a pas son code, le site refuse les commandes quand SumUp est actif (garde-fou), pour ne jamais encaisser une commande que la cuisine ne verrait pas.

Si le site passe sur un vrai nom de domaine : ajouter aussi la variable (type *Text*) `PUBLIC_BASE_URL` = `https://le-domaine.fr` et retirer `SITE_NOINDEX`.

## 3. Vérifier

1. Ouvrir `https://<le-site>/cuisine` (ou le lien *Dashboard* en bas du site), entrer le code d'accès.
2. Ouvrir l'onglet **Diagnostic** (`/cuisine/diagnostic`) : tout doit être **vert** (clé présente, *Connexion à SumUp* OK, mode RÉEL, cuisine OK, adresse en https, stockage D1). Le test de connexion est en lecture seule : il ne crée aucun paiement.
3. **Commande test réelle à petit prix** (une canette à 2 €), payée par carte sur le site :
   - la commande apparaît en cuisine avec l'alarme ;
   - *Accepter* → *Prête* → *Récupérée* ; la page de suivi du client suit en direct ;
   - rembourser le paiement depuis l'appli SumUp.

Pour ce test réel, l'onglet **Diagnostic** a un bouton **Passer une commande test (1 €)** : article réservé au dashboard, invisible sur la carte, utilisable même restaurant fermé.

## 3 bis. Alerte sur les téléphones (ntfy)

À chaque commande payée, une alerte avec le détail (numéro, heure de retrait, articles) arrive sur les téléphones abonnés.

1. Choisir un nom secret, long et sans sens (ex. `le43-cuisine-x7k29qm4t`) : c'est lui qui protège les alertes, comme un mot de passe.
2. Sur chaque téléphone à prévenir : installer l'application gratuite **ntfy** (App Store / Google Play), *S'abonner à un sujet*, saisir ce nom. Autoriser les notifications.
3. Dans Cloudflare : secret `NTFY_TOPIC` = ce même nom, puis *Deploy*.
4. Page `/cuisine/diagnostic` → bouton **Envoyer une alerte d'essai** : le téléphone doit sonner.

Seul le prénom du client figure dans l'alerte (jamais le téléphone). Pour retirer quelqu'un : il se désabonne ; pour changer de mot de passe : nouveau nom dans le secret et dans les appareils.

## 4. Brancher une caisse ou une imprimante plus tard

Le site est prêt : `src/lib/pos/index.ts` envoie chaque commande payée à un « adaptateur » choisi par la variable `POS_PROVIDER` (`none` par défaut, `log` pour tester, `sumup-pos` réservé à la caisse SumUp).

- La **Caisse Pro** SumUp (ex-Tiller) s'arrête fin 2026 et n'accepte plus de nouvelle intégration.
- Pour la **nouvelle caisse SumUp** : demander l'accès à l'API *External Sale* à SumUp (partnerships@sumup.com ; l'accès est annoncé à partir du T2 2027 pour la France), puis écrire l'adaptateur `sumup-pos` (CreateSale à l'encaissement, UpdateSaleStatus aux changements d'état), définir `POS_PROVIDER=sumup-pos` et `SUMUP_POS_VENDOR_ID`.
- Un échec d'envoi n'empêche jamais la commande d'arriver en cuisine ; il est noté sur la commande et compté dans le diagnostic.
- **Imprimante de tickets** (ex. Epson TM-m30III en réseau) : à brancher de la même façon (un adaptateur ou une page de consultation de la file d'impression), une fois le modèle connu.
