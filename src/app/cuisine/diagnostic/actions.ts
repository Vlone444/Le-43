"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { isKitchenAuthed } from "@/lib/kitchen-auth";
import { mailConfigured } from "@/lib/mail";
import { createTestOrder } from "@/lib/orders/service";
import { ticketNumber } from "@/lib/orders/types";

export type TestResult = { ok: boolean; message: string } | null;

export async function simulateOrder(_prev: TestResult, form: FormData): Promise<TestResult> {
  if (!(await isKitchenAuthed())) return { ok: false, message: "Session expirée : recharge la page." };
  const raw = String(form.get("email") ?? "").trim();
  const email = raw ? z.email().max(120).safeParse(raw) : null;
  if (email && !email.success) return { ok: false, message: "Cette adresse e-mail n'est pas valide." };
  const h = await headers();
  const base = (process.env.PUBLIC_BASE_URL || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? ""}`).replace(/\/$/, "");
  try {
    const order = await createTestOrder(base, email?.data);
    return { ok: true, message: `Commande d'essai ${ticketNumber(order.number)} créée.${email && mailConfigured() ? " Passe-la en « Prête » pour recevoir le deuxième mail." : ""}` };
  } catch (e) {
    console.error("[essai]", e);
    return { ok: false, message: "La commande d'essai n'a pas pu être créée." };
  }
}
