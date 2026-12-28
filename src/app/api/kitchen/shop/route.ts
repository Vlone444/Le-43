import { NextResponse } from "next/server";
import { z } from "zod";
import { addDays, nextServiceDay, serviceDay } from "@/lib/hours";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { isStockKey } from "@/lib/shop/state";
import { getShop, setShopValue, setStock } from "@/lib/shop/store";

export const dynamic = "force-dynamic";

const day = z.iso.date();
const stockKey = z.string().max(80).refine(isStockKey);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("pause"), for: z.enum(["30", "60", "tomorrow"]) }),
  z.object({ action: z.literal("resume") }),
  z.object({ action: z.literal("close"), day }),
  z.object({ action: z.literal("reopen"), day }),
  // `key` : ancien format, envoyé par les écrans restés ouverts depuis avant la mise à jour
  z.object({ action: z.literal("stock"), keys: z.array(stockKey).min(1).max(100).optional(), key: stockKey.optional(), out: z.boolean() }),
]);

/** Réglages du restaurant faits depuis le dashboard. Renvoie toujours l'état complet, à jour. */
export async function POST(req: Request) {
  if (!(await isKitchenAuthed())) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  const a = parsed.data;
  const now = new Date();
  if (a.action === "pause") {
    const until = a.for === "tomorrow" ? nextServiceDay(now) : new Date(now.getTime() + Number(a.for) * 60_000);
    await setShopValue("pause", until.toISOString());
  } else if (a.action === "resume") await setShopValue("pause", null);
  else if (a.action === "close") {
    const today = serviceDay(now);
    if (a.day < today || a.day > addDays(today, 365)) return NextResponse.json({ error: "Choisis une date à venir, dans l'année." }, { status: 400 });
    await setShopValue(`closed:${a.day}`, "1");
  } else if (a.action === "reopen") await setShopValue(`closed:${a.day}`, null);
  else {
    const keys = a.keys ?? (a.key ? [a.key] : []);
    if (!keys.length) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
    await setStock(keys, a.out);
  }
  return NextResponse.json({ shop: await getShop() });
}
