import { NextResponse } from "next/server";
import { syncPayment } from "@/lib/orders/service";
import { getStore } from "@/lib/orders/store";

export const dynamic = "force-dynamic";

/**
 * Webhook SumUp (return_url du checkout).
 * Corps : { "event_type": "CHECKOUT_STATUS_CHANGED", "id": "<checkout id>" }
 * Le message n'est pas signé : on ne s'y fie pas, on revérifie le statut via l'API.
 * Il faut répondre vite par un 2xx (sinon SumUp réessaie à 1, 5, 20 et 120 min).
 */
export async function POST(req: Request) {
  let body: { event_type?: string; id?: string } = {};
  try {
    body = await req.json();
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  if (body.event_type !== "CHECKOUT_STATUS_CHANGED" || typeof body.id !== "string" || body.id.length > 100) {
    return new NextResponse(null, { status: 204 });
  }
  try {
    const order = await getStore().findByCheckout(body.id);
    if (order) await syncPayment(order.id);
  } catch (e) {
    console.error("[sumup webhook]", e);
    // 500 → SumUp réessaiera plus tard
    return new NextResponse(null, { status: 500 });
  }
  return new NextResponse(null, { status: 204 });
}
