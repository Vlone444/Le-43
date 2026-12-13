import { NextResponse } from "next/server";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { kitchenOrders } from "@/lib/orders/service";
import { sumupMode } from "@/lib/sumup";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isKitchenAuthed())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  return NextResponse.json({ orders: await kitchenOrders(), mode: sumupMode(), now: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
