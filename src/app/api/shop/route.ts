import { NextResponse } from "next/server";
import { getShop } from "@/lib/shop/store";

export const dynamic = "force-dynamic";

/** État du restaurant pour le site public : pause, fermetures exceptionnelles, ruptures. */
export async function GET() {
  return NextResponse.json(await getShop(), { headers: { "Cache-Control": "no-store" } });
}
