import type { Metadata } from "next";
import { CheckoutFlow } from "@/components/order/CheckoutFlow";

export const metadata: Metadata = {
  title: "Ton panier",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="container" style={{ paddingTop: "calc(var(--header-h) + 50px)", minHeight: "80vh" }}>
      <CheckoutFlow />
    </div>
  );
}
