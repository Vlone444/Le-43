import { NextResponse } from "next/server";
import { getStore } from "@/lib/orders/store";
import { toPublicOrder } from "@/lib/orders/types";

export const dynamic = "force-dynamic";

/** Suivi public d'une commande (l'identifiant est long et aléatoire). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const order = await getStore().get(id);
  if (!order) return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
  return NextResponse.json(toPublicOrder(order), { headers: { "Cache-Control": "no-store" } });
}
