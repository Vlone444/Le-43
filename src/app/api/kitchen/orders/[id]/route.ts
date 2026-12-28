import { NextResponse } from "next/server";
import { z } from "zod";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { cancelOrder, OrderError, setKitchenStatus } from "@/lib/orders/service";

export const dynamic = "force-dynamic";

const schema = z.object({ status: z.enum(["paid", "preparing", "ready", "completed", "cancelled"]) });

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isKitchenAuthed())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  try {
    const { status } = parsed.data;
    return NextResponse.json({ order: status === "cancelled" ? await cancelOrder(id) : await setKitchenStatus(id, status) });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
