import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { fullAddress, site } from "@/content/site";

export const metadata: Metadata = { title: "Mentions légales" };

export default function Page() {
  return (
    <LegalPage title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>
        {site.legalName} — [forme juridique, capital] — {fullAddress}
        <br />
        SIRET : [à compléter] · Téléphone : {site.phone || "[à compléter]"} · E-mail : [à compléter]
        <br />
        Directeur de la publication : [nom du gérant]
      </p>
      <h2>Hébergement</h2>
      <p>[Nom de l&apos;hébergeur, adresse, téléphone]</p>
      <h2>Paiement</h2>
      <p>Les paiements en ligne sont traités par SumUp. Le 43 n&apos;a jamais accès aux données de carte bancaire.</p>
      <h2>Propriété intellectuelle</h2>
      <p>Logo, textes et visuels sont la propriété du 43 et ne peuvent être réutilisés sans autorisation.</p>
    </LegalPage>
  );
}
