import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { fullAddress, site } from "@/content/site";

export const metadata: Metadata = { title: "Mentions légales" };

const TODO = <em>en cours de mise à jour</em>;

export default function Page() {
  return (
    <LegalPage title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>
        {site.legalName}
        {site.legal.form && <> — {site.legal.form}</>} — {fullAddress}
        <br />
        SIRET : {site.legal.siret || TODO} · Téléphone : {site.phone || TODO} · E-mail : {site.email || TODO}
        <br />
        Directeur de la publication : {site.legal.director || TODO}
      </p>
      <h2>Hébergement</h2>
      <p>{site.legal.host}</p>
      <h2>Paiement</h2>
      <p>Les paiements en ligne sont traités par SumUp. Le 43 n&apos;a jamais accès aux données de carte bancaire.</p>
      <h2>Propriété intellectuelle</h2>
      <p>Logo, textes et visuels sont la propriété du 43 et ne peuvent être réutilisés sans autorisation.</p>
    </LegalPage>
  );
}
