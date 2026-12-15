import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { fullAddress, site } from "@/content/site";

export const metadata: Metadata = { title: "Conditions générales de vente" };

export default function Page() {
  return (
    <LegalPage title="Conditions générales de vente">
      <h2>1. Objet</h2>
      <p>
        Les présentes conditions régissent les commandes passées sur ce site pour un retrait au restaurant {site.name}, {fullAddress} (vente à
        emporter, « click &amp; collect »).
      </p>
      <h2>2. Commande</h2>
      <p>
        La commande est ferme après validation du paiement. Un numéro de commande est alors attribué et affiché. Les prix sont indiqués en euros TTC.
      </p>
      <h2>3. Paiement</h2>
      <p>Le paiement s&apos;effectue en ligne par carte bancaire via la solution sécurisée SumUp.</p>
      <h2>4. Retrait</h2>
      <p>
        La commande est à retirer au comptoir à l&apos;heure indiquée. Passé un délai de {site.legal.pickupGraceMinutes} minutes après l&apos;heure prévue, la qualité des produits
        ne peut plus être garantie.
      </p>
      <h2>5. Droit de rétractation</h2>
      <p>
        Conformément à l&apos;article L221-28 du Code de la consommation, le droit de rétractation ne s&apos;applique pas aux denrées alimentaires
        susceptibles de se détériorer rapidement.
      </p>
      <h2>6. Annulation et réclamation</h2>
      <p>Pour toute annulation ou réclamation, contactez le restaurant {site.phone ? <>au {site.phone}</> : "directement au comptoir"}
        {site.email && <> ou par e-mail à {site.email}</>} le plus tôt possible.</p>
      <h2>7. Allergènes</h2>
      <p>La liste des allergènes est disponible sur demande au restaurant.</p>
    </LegalPage>
  );
}
