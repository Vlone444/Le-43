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
   - la rembourser depuis l'onglet **Historique** du dashboard : c'est ce qui prouve que la clé SumUp a le droit de rembourser. Si SumUp refuse, le faire dans l'appli SumUp puis toucher *Déjà remboursé dans SumUp*.

Pour ce test réel, l'onglet **Diagnostic** a un bouton **Tester un vrai paiement (1 €)** : article réservé au dashboard, invisible sur la carte, utilisable même restaurant fermé.

## 3 bis. Au quotidien

- **Rush ou fermeture anticipée** : onglet *Diagnostic*, tout en bas → **Mettre les commandes en pause** (30 min, 1 h ou jusqu'à demain 5 h). Un bandeau le rappelle sur tous les onglets, avec *Reprendre*. Un client déjà sur la page de paiement SumUp peut encore finir de payer.
- **Rupture** : onglet *Stock*, éteindre le produit, la boisson, la sauce ou le supplément. Il reste « Épuisé » sur le site jusqu'à ce qu'on le rallume. Quand on coupe un ingrédient, une fenêtre propose de couper aussi les plats qui en contiennent ; quand il revient, elle propose de les remettre. La liste des ingrédients de chaque plat est dans `src/content/ingredients.ts` : à compléter quand une recette change. Elle remplit aussi la section « Non merci, sans… » que voit le client.
- **Allergènes** : la question est obligatoire avant le paiement. La réponse s'affiche en rouge sur la commande et en tête du ticket. L'alerte du téléphone dit seulement « Allergie signalée », sans le détail.
- **Jour férié, congés** : onglet *Réglages* → *Jours de fermeture exceptionnelle*. Les commandes déjà payées pour ce jour ne sont pas annulées toutes seules.
- **Annuler** : bouton « ⋯ » du ticket → *Annuler et rembourser*.
- **Rembourser une commande déjà remise** : onglet *Historique*, toucher la commande → **Rembourser**. Ou onglet *Commandes*, « Terminées récemment », bouton « ⋯ ».
- **Qui peut rembourser** : toute personne qui a le code du dashboard. Le choisir long et le changer si quelqu'un part.

## 3 ter. Notifications de l'équipe

Sur chaque téléphone, tablette ou PC à prévenir :

1. Ouvrir le dashboard et entrer le code. **Sur iPhone** : ouvrir le site dans Safari, *Partager* → *Sur l'écran d'accueil*, puis ouvrir le dashboard avec cette icône (Apple n'autorise les notifications que comme ça).
2. Onglet **Réglages** → activer **Notifications sur cet appareil**, accepter la demande du navigateur.
3. Même onglet → **Tester la notification**, puis verrouiller le téléphone : elle arrive dans la dizaine de secondes.

L'alerte arrive même dashboard fermé. *Se déconnecter* la coupe sur l'appareil. Téléphone perdu : changer `KITCHEN_SESSION_SECRET` coupe tous les appareils, chacun réactive ensuite les siennes.

Les appareils qui le peuvent confirment la réception (un iPhone affiche souvent l'alerte sans confirmer). Si aucun ne confirme dans les 10 secondes et que `NTFY_TOPIC` existe, l'alerte part aussi par ntfy (secours) : elle peut donc arriver deux fois. Un appareil qui confirmait et ne le fait plus recrée son lien à la prochaine ouverture du dashboard. Une seule icône « Le 43 » par téléphone : chaque ajout à l'écran d'accueil compte comme un nouvel appareil.

**Essayer sans payer** : onglet **Diagnostic** → **Simuler une commande (gratuit)**.

## 3 ter. Mails aux clients (Brevo)

Le client qui laisse son e-mail reçoit « Commande reçue » puis « Ta commande est prête ». Gratuit jusqu'à 300 mails par jour, sans nom de domaine.

1. Créer un compte sur brevo.com, ajouter et valider l'adresse d'expéditeur, contact.le43@gmail.com (*Expéditeurs, domaines et IP dédiées*).
2. *SMTP et API* → *Clés API* : créer une clé.
3. *Sécurité* → *IP autorisées* : désactiver le blocage pour les clés API (les adresses de Cloudflare changent sans arrêt).
4. Cloudflare, secrets : `BREVO_API_KEY` et `MAIL_FROM` (l'adresse validée), puis *Deploy*. Dans `src/content/site.ts`, passer `askEmail` à `true` : le champ e-mail (facultatif) revient dans le formulaire.
5. Diagnostic : *Mails aux clients* doit être « Actifs ».

Avec une adresse gratuite (gmail.com…), Brevo remplace l'adresse visible par une adresse en `@brevosend.com` ; le nom « Le 43 » reste. Avec le futur nom de domaine : l'authentifier dans Brevo et changer `MAIL_FROM`.

## 4. Brancher une caisse ou une imprimante plus tard

Le site est prêt : `src/lib/pos/index.ts` envoie chaque commande payée à un « adaptateur » choisi par la variable `POS_PROVIDER` (`none` par défaut, `log` pour tester, `sumup-pos` réservé à la caisse SumUp).

- La **Caisse Pro** SumUp (ex-Tiller) s'arrête fin 2026 et n'accepte plus de nouvelle intégration.
- Pour la **nouvelle caisse SumUp** : demander l'accès à l'API *External Sale* à SumUp (partnerships@sumup.com ; l'accès est annoncé à partir du T2 2027 pour la France), puis écrire l'adaptateur `sumup-pos` (CreateSale à l'encaissement, UpdateSaleStatus aux changements d'état), définir `POS_PROVIDER=sumup-pos` et `SUMUP_POS_VENDOR_ID`.
- Un échec d'envoi n'empêche jamais la commande d'arriver en cuisine ; il est noté sur la commande et compté dans le diagnostic.
- **Imprimante de tickets** (ex. Epson TM-m30III en réseau) : à brancher de la même façon (un adaptateur ou une page de consultation de la file d'impression), une fois le modèle connu.
