import { NextResponse } from "next/server";
import { checkPin, createSessionValue, KITCHEN_COOKIE } from "@/lib/kitchen-auth";
import { clearRateLimit, clientIp, strictRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const key = `kitchen-login:${clientIp(req)}`;
  if (!(await strictRateLimit(key, 6, 15 * 60_000))) {
    return NextResponse.json({ error: "Trop d'essais. Réessaie dans 15 minutes." }, { status: 429 });
  }
  // Plafond général, contre une attaque menée depuis beaucoup d'adresses à la fois
  if (!(await strictRateLimit("kitchen-login:all", 200, 60 * 60_000))) {
    return NextResponse.json({ error: "Connexion suspendue : trop d'essais. Réessaie dans une heure." }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as { pin?: unknown };
  const pin = typeof body.pin === "string" ? body.pin.slice(0, 32) : "";
  if (!checkPin(pin)) return NextResponse.json({ error: "Code incorrect." }, { status: 401 });
  await clearRateLimit(key);
  const { value, maxAge } = createSessionValue();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(KITCHEN_COOKIE, value, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
  return res;
}
