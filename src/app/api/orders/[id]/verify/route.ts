import { NextResponse } from "next/server";
import { OrderError, syncPayment } from "@/lib/orders/service";
import { toPublicOrder } from "@/lib/orders/types";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Appelé par le navigateur après le widget SumUp : revérifie le paiement auprès de SumUp. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!rateLimit(`verify:${clientIp(req)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Trop de requêtes." }, { status: 429 });
  }
  try {
    const order = await syncPayment(id);
    return NextResponse.json(toPublicOrder(order));
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("[verify]", e);
    return NextResponse.json({ error: "Vérification impossible pour le moment." }, { status: 502 });
  }
}
