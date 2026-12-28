/**
 * Mails au client : commande reçue, commande prête, ou commande annulée. Envoyés par Brevo (300 par jour gratuits, sans nom de domaine).
 *
 * Variables : BREVO_API_KEY et MAIL_FROM (l'adresse d'expéditeur validée dans Brevo). Sans elles, aucun mail ne part.
 * Un échec d'envoi ne bloque jamais la commande : il est noté dans les journaux.
 */
import "server-only";
import { fullAddress, mapsDirectionsUrl, site } from "@/content/site";
import { esc } from "@/lib/html";
import { formatTime } from "@/lib/hours";
import { eur } from "@/lib/money";
import { ticketNumber, type Order } from "@/lib/orders/types";

const API = "https://api.brevo.com/v3";

export function mailConfigured() {
  return Boolean(process.env.BREVO_API_KEY?.trim() && process.env.MAIL_FROM?.trim());
}

async function brevo(path: string, body?: unknown): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch(`${process.env.BREVO_API_URL || API}${path}`, {
      method: body ? "POST" : "GET",
      headers: { "api-key": process.env.BREVO_API_KEY!.trim(), accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (res.ok) return { ok: true, message: "OK" };
    const detail = ((await res.json().catch(() => null)) as { message?: string } | null)?.message;
    return { ok: false, message: `Brevo a répondu ${res.status}${detail ? ` : ${detail.slice(0, 200)}` : ""}` };
  } catch (e) {
    return { ok: false, message: `Brevo injoignable (${(e as Error).name === "TimeoutError" ? "délai dépassé" : "erreur réseau"}).` };
  }
}

/** Teste la clé sans envoyer de mail (page de diagnostic). */
export const pingMail = () => brevo("/account");

export type MailKind = "received" | "ready" | "cancelled";

function content(order: Order, kind: MailKind) {
  const n = ticketNumber(order.number);
  const first = order.customer.name.split(/\s+/)[0] ?? "";
  const time = formatTime(order.pickup.at);
  const track = order.origin ? `${order.origin}/commande/${order.id}` : null;
  const title = { ready: "Ta commande est prête\u00a0!", received: "Commande reçue", cancelled: "Commande annulée" }[kind];
  const refunded = order.refund?.status === "done";
  const lead =
    kind === "ready"
      ? `${first}, ta commande t'attend au comptoir. Donne ton numéro ou ton nom.`
      : kind === "cancelled"
        ? `Désolé ${first}, le restaurant a dû annuler ta commande. ${refunded ? `Tu es remboursé de ${eur(order.refund!.amount)} sur le moyen de paiement utilisé, sous quelques jours selon ta banque.` : `Le restaurant s'occupe de ton remboursement. Une question ? Appelle le ${site.phone}.`}`
        : `Merci ${first} ! Retrait ${order.pickup.mode === "asap" ? "prévu vers" : "à"} ${time} au comptoir. On t'écrit dès que c'est prêt.`;
  const subject = { ready: `Ta commande ${n} est prête`, received: `Commande ${n} reçue`, cancelled: `Commande ${n} annulée` }[kind];
  const lines = order.lines.map((l) => ({ name: `${l.quantity} × ${l.name}`, options: l.options.join(" · "), total: eur(l.total) }));

  const button = (href: string, label: string) =>
    `<a href="${esc(href)}" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;font-weight:600;padding:13px 24px;border-radius:999px">${label}</a>`;
  const htmlContent = `<!doctype html><html lang="fr"><body style="margin:0;background:#f5f5f7;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1d1d1f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px"><tr><td style="padding:32px 28px;text-align:center">
<p style="margin:0 0 18px;font-weight:700">${esc(site.name)}</p>
<h1 style="margin:0 0 10px;font-size:26px;line-height:1.2">${title}</h1>
<p style="margin:0 0 22px;font-size:16px;line-height:1.5;color:#515154">${esc(lead)}</p>
<p style="margin:0;font-size:13px;color:#6e6e73">Ton numéro</p>
<p style="margin:0 0 22px;font-size:44px;font-weight:800;line-height:1.2">${n}</p>
${kind === "ready" ? button(mapsDirectionsUrl, "Itinéraire") : track ? button(track, "Suivre ma commande") : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px;border-top:1px solid #e3e3e8;font-size:15px;text-align:left">
${lines.map((l) => `<tr><td style="padding:12px 0 0">${esc(l.name)}${l.options ? `<br><span style="font-size:13px;color:#6e6e73">${esc(l.options)}</span>` : ""}</td><td align="right" valign="top" style="padding:12px 0 0;white-space:nowrap">${l.total}</td></tr>`).join("\n")}
<tr><td style="padding:16px 0 0;font-weight:700">Total payé</td><td align="right" style="padding:16px 0 0;font-weight:700">${eur(order.total)}</td></tr></table>
<p style="margin:26px 0 0;font-size:13px;line-height:1.5;color:#6e6e73">${esc(fullAddress)}<br>${esc(site.phone)}</p>
</td></tr></table></td></tr></table></body></html>`;

  const textContent = [
    title,
    lead,
    `Ton numéro : ${n}`,
    ...lines.map((l) => `${l.name}${l.options ? ` (${l.options})` : ""} — ${l.total}`),
    `Total payé : ${eur(order.total)}`,
    ...(track ? [`Suivi : ${track}`] : []),
    `${site.name}, ${fullAddress} — ${site.phone}`,
  ].join("\n");
  return { subject: order.test ? `ESSAI · ${subject}` : subject, htmlContent, textContent };
}

/** Écrit au client s'il a laissé son e-mail. Ne lève jamais d'exception. */
export async function mailCustomer(order: Order, kind: MailKind): Promise<void> {
  const to = order.customer.email;
  if (!to || !mailConfigured()) return;
  const res = await brevo("/smtp/email", { sender: { name: site.name, email: process.env.MAIL_FROM!.trim() }, to: [{ email: to }], ...content(order, kind) });
  if (!res.ok) console.error(`[mail] échec (${kind}) pour ${order.id} : ${res.message}`);
}
