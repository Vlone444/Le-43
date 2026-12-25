import type { Metadata } from "next";
import { mailConfigured } from "@/lib/mail";
import { CheckoutFlow } from "@/components/order/CheckoutFlow";

export const metadata: Metadata = {
  title: "Ton panier",
  robots: { index: false },
};

// Les réglages des mails se lisent à chaque visite, pas à la construction du site
export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  return (
    <div className="container" style={{ paddingTop: "calc(var(--header-h) + 50px)", minHeight: "80vh" }}>
      <CheckoutFlow mail={mailConfigured()} />
    </div>
  );
}
