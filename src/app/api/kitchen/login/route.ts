import { NextResponse } from "next/server";
import { checkPin, createSessionValue, KITCHEN_COOKIE } from "@/lib/kitchen-auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!rateLimit(`kitchen-login:${clientIp(req)}`, 6, 5 * 60_000)) {
    return NextResponse.json({ error: "Trop d'essais. Patientez 5 minutes." }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as { pin?: unknown };
  const pin = typeof body.pin === "string" ? body.pin.slice(0, 32) : "";
  if (!checkPin(pin)) return NextResponse.json({ error: "Code incorrect." }, { status: 401 });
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
