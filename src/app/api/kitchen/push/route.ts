import { after, NextResponse } from "next/server";
import { z } from "zod";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { pushHello, pushPublicKey, pushTo } from "@/lib/push/send";
import { getDevice, missedLast, removeDevice, saveDevice, stampDevices } from "@/lib/push/store";

export const dynamic = "force-dynamic";

/** Services de notifications des navigateurs : le serveur n'écrit jamais à une autre adresse. */
const PUSH_HOSTS = /(^|\.)(googleapis\.com|google\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const endpoint = z.url({ protocol: /^https$/ }).max(1000).refine((u) => PUSH_HOSTS.test(new URL(u).hostname));
const b64 = (bytes: number) => z.string().max(200).refine((v) => Buffer.from(v, "base64url").length === bytes);
const schema = z.object({ endpoint, keys: z.object({ p256dh: b64(65), auth: b64(16) }), /** Ancien lien de cet appareil, qui ne marchait plus */ replaces: endpoint.optional() });

/** Essai : le temps de verrouiller le téléphone */
const TEST_DELAY_MS = 8_000;

const denied = () => NextResponse.json({ error: "Non autorisé." }, { status: 401 });

export async function GET() {
  if (!(await isKitchenAuthed())) return denied();
  return NextResponse.json({ key: pushPublicKey() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!(await isKitchenAuthed())) return denied();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ce navigateur n'est pas pris en charge." }, { status: 400 });
  const { replaces, ...sub } = parsed.data;
  const device = { ...sub, origin: (process.env.PUBLIC_BASE_URL || new URL(req.url).origin).replace(/\/$/, "") };
  await saveDevice(device);
  if (replaces && replaces !== device.endpoint) await removeDevice(replaces);
  const query = new URL(req.url).searchParams;
  // ?hello=1 : activation à l'instant (et pas simple réenregistrement à l'ouverture)
  if (query.has("hello") && !(await pushHello(device))) {
    return NextResponse.json({ error: "le service de notifications a refusé l'envoi. Réessaie dans une minute." }, { status: 502 });
  }
  // ?test=1 : une alerte dans quelques secondes, pour vérifier téléphone verrouillé
  if (query.has("test")) {
    after(async () => {
      await new Promise((r) => setTimeout(r, TEST_DELAY_MS));
      await pushTo(device, { title: "Essai réussi", body: "Les commandes arriveront comme ça sur cet appareil.", url: "/cuisine/reglages", tag: "le43-essai" });
    });
  }
  const known = await getDevice(device.endpoint);
  return NextResponse.json({ ok: true, seenAt: known?.seenAt ?? null, missed: !!known && missedLast(known), now: new Date().toISOString() });
}

/**
 * Un appareil confirme qu'une alerte est arrivée. Pas de session demandée : elle peut avoir expiré pendant que l'appli
 * était fermée. L'adresse de l'appareil est secrète, et on ne fait que noter l'heure s'il est connu.
 */
export async function PATCH(req: Request) {
  const body = z.object({ endpoint }).safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  await stampDevices("seenAt", [body.data.endpoint]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!(await isKitchenAuthed())) return denied();
  const body = (await req.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (typeof body?.endpoint === "string") await removeDevice(body.endpoint);
  return NextResponse.json({ ok: true });
}
