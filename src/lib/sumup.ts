/**
 * Client SumUp (paiements en ligne) — API Checkouts v0.1.
 * Doc : https://developer.sumup.com/online-payments/checkouts/card-widget
 *
 * Mode « simulation » automatique tant que SUMUP_API_KEY / SUMUP_MERCHANT_CODE
 * ne sont pas renseignés : tout le parcours fonctionne avec un faux paiement.
 */
import "server-only";

const API = "https://api.sumup.com/v0.1";

export type SumUpCheckout = {
  id: string;
  checkout_reference: string;
  amount: number;
  currency: string;
  status: "PENDING" | "PAID" | "FAILED" | "EXPIRED" | string;
  transaction_code?: string;
  transactions?: { id: string; transaction_code?: string; status?: string; amount?: number }[];
};

export class SumUpError extends Error {
  constructor(
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

export function sumupMode(): "live" | "mock" {
  return process.env.SUMUP_API_KEY && process.env.SUMUP_MERCHANT_CODE ? "live" : "mock";
}

async function call<T>(pathname: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${pathname}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.SUMUP_API_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...init?.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  if (!res.ok) {
    // On ne journalise jamais la clé, seulement le code et le message SumUp
    let detail = text.slice(0, 300);
    try {
      const j = JSON.parse(text);
      detail = j.message || j.error_message || j.error_code || detail;
    } catch {}
    throw new SumUpError(`SumUp ${res.status} : ${detail}`, res.status);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

export async function createCheckout(params: {
  reference: string;
  amountCents: number;
  description: string;
  /** URL de notification serveur (webhook CHECKOUT_STATUS_CHANGED) */
  returnUrl?: string;
  /** URL de retour navigateur (3-D Secure, moyens de paiement alternatifs) */
  redirectUrl?: string;
}) {
  return call<SumUpCheckout>("/checkouts", {
    method: "POST",
    body: JSON.stringify({
      checkout_reference: params.reference,
      amount: Math.round(params.amountCents) / 100,
      currency: "EUR",
      merchant_code: process.env.SUMUP_MERCHANT_CODE,
      description: params.description,
      ...(params.returnUrl ? { return_url: params.returnUrl } : {}),
      ...(params.redirectUrl ? { redirect_url: params.redirectUrl } : {}),
    }),
  });
}

export async function getCheckout(id: string) {
  return call<SumUpCheckout>(`/checkouts/${encodeURIComponent(id)}`);
}
