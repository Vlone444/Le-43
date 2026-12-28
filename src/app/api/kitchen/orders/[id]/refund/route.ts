import { NextResponse } from "next/server";
import { z } from "zod";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { OrderError, refundOrder } from "@/lib/orders/service";

export const dynamic = "force-dynamic";

const schema = z.object({ manual: z.boolean().optional() });

/** Rembourse une commande payée ; `manual` note seulement qu'elle l'a déjà été dans SumUp. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isKitchenAuthed())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  try {
    return NextResponse.json({ order: await refundOrder(id, parsed.data) });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
