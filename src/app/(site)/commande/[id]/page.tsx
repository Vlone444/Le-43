import type { Metadata } from "next";
import { OrderTracker } from "@/components/order/OrderTracker";

export const metadata: Metadata = {
  title: "Suivi de commande",
  robots: { index: false, follow: false },
};

export default async function OrderStatusPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="container" style={{ paddingTop: "calc(var(--header-h) + 50px)", minHeight: "80vh" }}>
      <OrderTracker id={id} />
    </div>
  );
}
