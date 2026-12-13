import { NextResponse } from "next/server";
import { z } from "zod";
import { mockPay, OrderError } from "@/lib/orders/service";
import { toPublicOrder } from "@/lib/orders/types";

export const dynamic = "force-dynamic";

/** Paiement simulé — refusé dès que les clés SumUp sont configurées. */
export async function POST(req: Request) {
  const parsed = z.object({ orderId: z.string().max(64), outcome: z.enum(["success", "fail"]) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  try {
    const order = await mockPay(parsed.data.orderId, parsed.data.outcome);
    return NextResponse.json(toPublicOrder(order));
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
