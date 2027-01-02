import { NextResponse } from "next/server";
import { z } from "zod";
import { createOrder, OrderError } from "@/lib/orders/service";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { SumUpError } from "@/lib/sumup";
import { productsById } from "@/content/menu";
import { isKitchenAuthed } from "@/lib/kitchen-auth";

export const dynamic = "force-dynamic";

const id = z.string().min(1).max(64);

const schema = z.object({
  items: z
    .array(
      z.object({
        productId: id,
        quantity: z.number().int().min(1).max(20),
        selections: z.record(id, z.array(id).max(12)),
      }),
    )
    .min(1)
    .max(40),
  customer: z.object({
    name: z.string().trim().min(2, "Indique ton nom.").max(60),
    phone: z
      .string()
      .trim()
      .regex(/^(?:\+33[\s.]?|0)[1-9](?:[\s.-]?\d{2}){4}$/, "Numéro de téléphone invalide."),
    email: z.union([z.literal(""), z.email("E-mail invalide.").max(120)]).optional(),
  }),
  pickup: z.object({ mode: z.enum(["asap", "slot"]), at: z.iso.datetime().optional() }),
  note: z.string().trim().max(300).optional(),
  // Réponse obligatoire ; vide = rien à signaler
  allergies: z.string({ error: "Indique s'il y a des allergènes à signaler (recharge la page si tu ne vois pas la question)." }).trim().max(200),
  acceptTerms: z.literal(true, { error: "Merci d'accepter les conditions de vente." }),
});

export async function POST(req: Request) {
  if (!rateLimit(`order:${clientIp(req)}`, 8, 60_000)) {
    return NextResponse.json({ error: "Trop de tentatives, réessaie dans une minute." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Données invalides." }, { status: 400 });
  }
  // Article d'essai : réservé au dashboard, sinon n'importe qui pourrait faire sonner la cuisine pour 1 €
  if (parsed.data.items.some((i) => productsById.get(i.productId)?.staffOnly) && !(await isKitchenAuthed())) {
    return NextResponse.json({ error: "Article réservé au restaurant : connecte-toi d'abord au dashboard." }, { status: 403 });
  }
  const baseUrl = (process.env.PUBLIC_BASE_URL || new URL(req.url).origin).replace(/\/$/, "");
  try {
    const { order, payUrl } = await createOrder(parsed.data, baseUrl);
    return NextResponse.json({
      orderId: order.id,
      total: order.total,
      payment: { provider: order.payment.provider, url: payUrl },
    });
  } catch (e) {
    if (e instanceof OrderError) return NextResponse.json({ error: e.message }, { status: e.status });
    if (e instanceof SumUpError) {
      console.error("[orders] SumUp:", e.message);
      return NextResponse.json({ error: "Le paiement en ligne est momentanément indisponible. Réessaie dans un instant ou passe au restaurant." }, { status: 502 });
    }
    console.error("[orders]", e);
    return NextResponse.json({ error: "Erreur inattendue, réessaie." }, { status: 500 });
  }
}
