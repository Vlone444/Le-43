import { NextResponse } from "next/server";
import { z } from "zod";
import { serviceDay } from "@/lib/hours";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { orderHistory } from "@/lib/orders/service";

export const dynamic = "force-dynamic";

/** Commandes payées d'une journée (?jour=2026-12-31, aujourd'hui par défaut) et leur total. */
export async function GET(req: Request) {
  if (!(await isKitchenAuthed())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const asked = z.iso.date().safeParse(new URL(req.url).searchParams.get("jour"));
  const day = asked.success ? asked.data : serviceDay(new Date());
  return NextResponse.json({ day, ...(await orderHistory(day)) }, { headers: { "Cache-Control": "no-store" } });
}
