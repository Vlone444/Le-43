/**
 * Alerte sur téléphone à chaque commande payée, via ntfy (https://ntfy.sh, gratuit, sans compte).
 *
 * Mise en service : installer l'application « ntfy » sur chaque téléphone à prévenir et s'abonner à un nom
 * secret (ex. « le43-cuisine-x7k29q »). Ce même nom se saisit dans le secret NTFY_TOPIC de Cloudflare.
 * Le nom du sujet joue le rôle de mot de passe : il doit être long et impossible à deviner.
 *
 * Variables : NTFY_TOPIC (obligatoire pour activer), NTFY_SERVER (par défaut https://ntfy.sh), NTFY_TOKEN (si le serveur est protégé).
 * Un échec d'envoi n'empêche jamais la commande d'arriver en cuisine : il est seulement noté dans les journaux.
 */
import "server-only";
import { formatTime } from "@/lib/hours";
import { eur } from "@/lib/money";
import { priceCart } from "@/lib/pricing";
import { ticketNumber, type Order } from "@/lib/orders/types";

export function notifyConfigured() {
  return Boolean(process.env.NTFY_TOPIC?.trim());
}

type Alert = { title: string; message: string; priority?: 1 | 2 | 3 | 4 | 5; tags?: string[]; click?: string };

async function publish(alert: Alert): Promise<{ ok: boolean; message: string; retry?: boolean }> {
  const topic = process.env.NTFY_TOPIC?.trim();
  if (!topic) return { ok: false, message: "NTFY_TOPIC absent." };
  const server = (process.env.NTFY_SERVER?.trim() || "https://ntfy.sh").replace(/\/$/, "");
  try {
    // Corps JSON : accepte les accents et les emojis (pas d'en-têtes HTTP à encoder)
    const res = await fetch(server, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(process.env.NTFY_TOKEN ? { Authorization: `Bearer ${process.env.NTFY_TOKEN}` } : {}) },
      body: JSON.stringify({ topic, ...alert }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      // ntfy.sh limite les envois par adresse IP, et celles de Cloudflare sont partagées avec d'autres sites : un 429 peut arriver sans que Le 43 y soit pour rien
      const code = ((await res.json().catch(() => null)) as { code?: number } | null)?.code;
      return {
        ok: false,
        message: res.status === 429 ? `ntfy est saturé et a refusé l'envoi (429${code ? `, code ${code}` : ""}).` : `ntfy a répondu ${res.status}.`,
        retry: res.status === 429 || res.status >= 500,
      };
    }
    return { ok: true, message: "Alerte envoyée." };
  } catch (e) {
    return { ok: false, message: `ntfy injoignable (${(e as Error).name === "TimeoutError" ? "délai dépassé" : "erreur réseau"}).` };
  }
}

type AlertOrder = Pick<Order, "number" | "customer" | "pickup" | "lines" | "total" | "note">;

/** Contenu de l'alerte d'une commande (le même pour les vraies commandes et l'essai). */
function orderAlert(order: AlertOrder, kitchenUrl?: string): Alert {
  const lines = order.lines.map((l) => `${l.quantity}× ${l.name}${l.options.length ? ` (${l.options.join(", ")})` : ""}`);
  const when = order.pickup.mode === "asap" ? "dès que possible" : `retrait ${formatTime(order.pickup.at)}`;
  const first = order.customer.name.split(/\s+/)[0] ?? "";
  return {
    title: `Nouvelle commande ${ticketNumber(order.number)} · ${eur(order.total)}`,
    message: [`${first} · ${when}`, ...lines, ...(order.note ? [`Note : ${order.note}`] : [])].join("\n"),
    priority: 4,
    tags: ["hamburger", "bell"],
    ...(kitchenUrl ? { click: kitchenUrl } : {}),
  };
}

/** Attentes avant chaque nouvel essai (en tout moins de 30 s, la limite de Cloudflare après la réponse). */
const RETRY_MS = [3_000, 6_000, 11_000];

/** Alerte de nouvelle commande payée. Ne lève jamais d'exception. */
export async function notifyNewOrder(order: Order, kitchenUrl?: string): Promise<void> {
  if (!notifyConfigured()) return;
  const alert = orderAlert(order, kitchenUrl);
  let res = await publish(alert);
  for (const ms of RETRY_MS) {
    if (res.ok || !res.retry) break;
    await new Promise((r) => setTimeout(r, ms));
    res = await publish(alert);
  }
  if (!res.ok) console.error(`[notify] échec pour ${order.id} : ${res.message}`);
}

/**
 * Alerte d'essai (bouton de la page de diagnostic) : une commande de smash burgers d'exemple, aux prix de la carte.
 * Le titre commence par « ESSAI » pour que la cuisine ne la prépare pas ; rien n'est enregistré.
 */
export async function notifyTest(kitchenUrl?: string) {
  const { lines, total } = priceCart([
    { productId: "le-43-authentique", selections: { formule: ["menu"], boisson: ["coca"], supplements: ["cheddar"] }, quantity: 1 },
    { productId: "double-cheese", selections: { formule: ["seul"], supplements: [] }, quantity: 1 },
  ]);
  const alert = orderAlert(
    {
      number: 43,
      customer: { name: "Client", phone: "" },
      pickup: { mode: "slot", at: new Date(Date.now() + 20 * 60_000).toISOString() },
      lines,
      total,
      note: "sans cornichons",
    },
    kitchenUrl,
  );
  return publish({ ...alert, title: `ESSAI · ${alert.title}` });
}
