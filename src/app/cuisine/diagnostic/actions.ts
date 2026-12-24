"use server";

import { headers } from "next/headers";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { notifyTest } from "@/lib/notify";

export type TestResult = { ok: boolean; message: string } | null;

export async function sendTestAlert(): Promise<TestResult> {
  if (!(await isKitchenAuthed())) return { ok: false, message: "Session expirée : recharge la page." };
  const h = await headers();
  const base = (process.env.PUBLIC_BASE_URL || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? ""}`).replace(/\/$/, "");
  const r = await notifyTest(`${base}/cuisine`);
  return r.ok ? { ok: true, message: "Alerte envoyée. Elle arrive dans quelques secondes." } : { ok: false, message: `Échec de l'envoi : ${r.message}` };
}
