/** Session de l'écran cuisine : cookie signé HMAC, httpOnly. */
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const KITCHEN_COOKIE = "le43_kitchen";
const MAX_AGE_S = 30 * 24 * 3600; // la tablette reste connectée 30 jours

function secret() {
  const s = process.env.KITCHEN_SESSION_SECRET;
  if (!s || s.length < 16) {
    if (process.env.NODE_ENV === "production") throw new Error("KITCHEN_SESSION_SECRET manquant ou trop court");
    return "dev-only-secret-change-me-please";
  }
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function checkPin(pin: string) {
  const expected = process.env.KITCHEN_PIN || (process.env.NODE_ENV === "production" ? "" : "4343");
  if (!expected) return false;
  return safeEqual(pin, expected);
}

export function createSessionValue() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_S;
  const payload = `k.${exp}`;
  return { value: `${payload}.${sign(payload)}`, maxAge: MAX_AGE_S };
}

export function verifySessionValue(value?: string) {
  if (!value) return false;
  const i = value.lastIndexOf(".");
  if (i < 0) return false;
  const payload = value.slice(0, i);
  const sig = value.slice(i + 1);
  if (!safeEqual(sig, sign(payload))) return false;
  const exp = Number(payload.split(".")[1]);
  return Number.isFinite(exp) && exp * 1000 > Date.now();
}

export async function isKitchenAuthed() {
  const jar = await cookies();
  return verifySessionValue(jar.get(KITCHEN_COOKIE)?.value);
}

/** L'écran cuisine est utilisable : code d'accès et secret de session définis. */
export function kitchenConfigured() {
  return (process.env.KITCHEN_PIN ?? "").length >= 4 && (process.env.KITCHEN_SESSION_SECRET ?? "").length >= 16;
}
