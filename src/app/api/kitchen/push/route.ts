import { NextResponse } from "next/server";
import { z } from "zod";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { pushHello, pushPublicKey } from "@/lib/push/send";
import { removeDevice, saveDevice } from "@/lib/push/store";

export const dynamic = "force-dynamic";

/** Services de notifications des navigateurs : le serveur n'écrit jamais à une autre adresse. */
const PUSH_HOSTS = /(^|\.)(googleapis\.com|google\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const endpoint = z.url({ protocol: /^https$/ }).max(1000).refine((u) => PUSH_HOSTS.test(new URL(u).hostname));
const b64 = (bytes: number) => z.string().max(200).refine((v) => Buffer.from(v, "base64url").length === bytes);
const schema = z.object({ endpoint, keys: z.object({ p256dh: b64(65), auth: b64(16) }) });

const denied = () => NextResponse.json({ error: "Non autorisé." }, { status: 401 });

export async function GET() {
  if (!(await isKitchenAuthed())) return denied();
  return NextResponse.json({ key: pushPublicKey() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!(await isKitchenAuthed())) return denied();
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ce navigateur n'est pas pris en charge." }, { status: 400 });
  const device = { ...parsed.data, origin: (process.env.PUBLIC_BASE_URL || new URL(req.url).origin).replace(/\/$/, "") };
  await saveDevice(device);
  // ?hello=1 : activation à l'instant (et pas simple réenregistrement à l'ouverture)
  if (new URL(req.url).searchParams.has("hello") && !(await pushHello(device))) {
    return NextResponse.json({ error: "le service de notifications a refusé l'envoi. Réessaie dans une minute." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!(await isKitchenAuthed())) return denied();
  const body = (await req.json().catch(() => null)) as { endpoint?: unknown } | null;
  if (typeof body?.endpoint === "string") await removeDevice(body.endpoint);
  return NextResponse.json({ ok: true });
}
