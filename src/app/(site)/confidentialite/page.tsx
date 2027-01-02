import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function Page() {
  return (
    <LegalPage title="Confidentialité">
      <h2>Données collectées</h2>
      <p>
        Pour traiter une commande, nous collectons votre prénom{site.ordering.askEmail ? ", votre numéro de téléphone et, si vous le souhaitez, votre e-mail" : " et votre numéro de téléphone"}. Ces données servent
        uniquement à préparer votre commande et à vous contacter en cas de besoin.
        {site.ordering.askEmail && " Votre e-mail sert à vous envoyer la confirmation et à vous prévenir quand la commande est prête (envoi par notre prestataire Brevo)."}
      </p>
      <p>
        Si vous signalez des allergènes, cette information est transmise à la cuisine. Elle ne sert qu'à préparer cette commande et elle est supprimée avec elle.
      </p>
      <h2>Durée de conservation</h2>
      <p>Les commandes sont conservées 60 jours, puis supprimées automatiquement (hors obligations comptables).</p>
      <h2>Paiement</h2>
      <p>Les données bancaires sont saisies directement chez SumUp et ne sont jamais stockées par Le 43.</p>
      <h2>Cookies</h2>
      <p>
        Le site n&apos;utilise pas de cookie publicitaire. Votre panier est enregistré localement dans votre navigateur. La carte Google Maps de la page d&apos;accueil n&apos;est chargée que si vous cliquez sur « Afficher la carte » : Google peut alors déposer ses propres cookies. Ce choix est mémorisé dans votre navigateur.
      </p>
      <h2>Vos droits</h2>
      <p>Vous pouvez demander l&apos;accès, la rectification ou la suppression de vos données en contactant le restaurant{site.email ? ` : ${site.email}` : " (au comptoir ou par téléphone)"}.</p>
    </LegalPage>
  );
}
