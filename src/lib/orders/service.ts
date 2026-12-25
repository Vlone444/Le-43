/**
 * Logique métier des commandes (côté serveur uniquement).
 */
import "server-only";
import { randomBytes } from "node:crypto";
import { isTestCart } from "@/content/menu";
import { after } from "next/server";
import { site } from "@/content/site";
import { canOrderNow, earliestPickup, isOpenAt, parisDateKey, pickupSlots } from "@/lib/hours";
import { priceCart, type CartItemInput, type PricedLine } from "@/lib/pricing";
import { createCheckout, getCheckout, sumupMode, SumUpError, type SumUpCheckout } from "@/lib/sumup";
import { kitchenConfigured } from "@/lib/kitchen-auth";
import { pushToPos } from "@/lib/pos";
import { mailCustomer } from "@/lib/mail";
import { notifyNewOrder } from "@/lib/notify";
import { getStore } from "./store";
import type { Order, OrderStatus } from "./types";

export class OrderError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export type CreateOrderInput = {
  items: CartItemInput[];
  customer: { name: string; phone: string; email?: string };
  pickup: { mode: "asap" | "slot"; at?: string };
  note?: string;
};

function newOrderId() {
  // 16 caractères aléatoires : impossible à deviner (sert de « clé » de la page de suivi)
  return `o_${randomBytes(12).toString("base64url")}`;
}

function resolvePickup(pickup: CreateOrderInput["pickup"], now: Date) {
  const earliest = earliestPickup(now);
  if (pickup.mode === "asap") return { mode: "asap" as const, at: earliest.toISOString() };
  if (!pickup.at) throw new OrderError("Choisis une heure de retrait.");
  const at = new Date(pickup.at);
  if (Number.isNaN(at.getTime())) throw new OrderError("Heure de retrait invalide.");
  if (at.getTime() < earliest.getTime() - 5 * 60_000) throw new OrderError("Ce créneau n'est plus disponible, choisis-en un autre.");
  // Tolérance de 5 min : le client a pu choisir son créneau juste avant qu'il expire
  if (!pickupSlots(new Date(now.getTime() - 5 * 60_000)).some((x) => Math.abs(new Date(x.value).getTime() - at.getTime()) < 60_000)) {
    if (site.ordering.enforceHours && !isOpenAt(at)) throw new OrderError("Le restaurant est fermé à cette heure-là.");
    throw new OrderError("Ce créneau n'est plus disponible, choisis-en un autre.");
  }
  return { mode: "slot" as const, at: at.toISOString() };
}

/** Résumé affiché sur la page de paiement SumUp, sous le nom du restaurant. */
function checkoutDescription(lines: PricedLine[]) {
  const text = lines.map((l) => `${l.quantity}× ${l.name}`).join(", ");
  return text.length > 200 ? `${text.slice(0, 199)}…` : text;
}

export async function createOrder(input: CreateOrderInput, baseUrl: string) {
  const now = new Date();
  if (input.pickup.mode === "asap" && !canOrderNow(now) && !isTestCart(input.items)) {
    throw new OrderError("Le restaurant est fermé pour le moment. Choisis un créneau plus tard.");
  }
  let priced;
  try {
    priced = priceCart(input.items);
  } catch (e) {
    throw new OrderError((e as Error).message);
  }
  if (priced.total < 100) throw new OrderError("Montant minimum : 1 €.");

  const mode = sumupMode();
  // Garde-fou : jamais de vrai paiement si la cuisine ne peut pas voir les commandes (code d'accès manquant)
  if (mode === "live" && process.env.NODE_ENV === "production" && !kitchenConfigured()) {
    console.error("[orders] SumUp est actif mais KITCHEN_PIN / KITCHEN_SESSION_SECRET manquent : commande refusée");
    throw new OrderError("La commande en ligne est momentanément indisponible. Appelle le restaurant.", 503);
  }
  const order: Order = {
    id: newOrderId(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    status: "pending_payment",
    customer: { name: input.customer.name, phone: input.customer.phone, email: input.customer.email || undefined },
    pickup: resolvePickup(input.pickup, now),
    note: input.note || undefined,
    lines: priced.lines,
    total: priced.total,
    payment: { provider: mode === "live" ? "sumup" : "mock" },
    origin: baseUrl,
  };

  let payUrl: string | undefined;
  if (mode === "live") {
    const https = baseUrl.startsWith("https://");
    const checkout = await createCheckout({
      reference: order.id,
      amountCents: order.total,
      description: checkoutDescription(order.lines),
      returnUrl: https ? `${baseUrl}/api/sumup/webhook` : undefined,
      redirectUrl: https ? `${baseUrl}/commande/${order.id}` : undefined,
    });
    if (!checkout.hosted_checkout_url) throw new SumUpError("SumUp n'a pas fourni de page de paiement.");
    order.payment.checkoutId = checkout.id;
    order.payment.status = checkout.status;
    payUrl = checkout.hosted_checkout_url;
  }

  await getStore().insert(order);
  return { order, payUrl };
}

/** Vérifie qu'un checkout SumUp correspond bien à la commande (référence, montant, devise). */
function checkoutMatches(order: Order, c: SumUpCheckout) {
  return c.checkout_reference === order.id && Math.round(c.amount * 100) === order.total && c.currency === "EUR";
}

function nextTicketNumber(all: Order[], at: Date) {
  const day = parisDateKey(at);
  const max = all.filter((o) => o.number && o.paidAt && parisDateKey(new Date(o.paidAt)) === day).reduce((m, o) => Math.max(m, o.number ?? 0), 0);
  return max + 1;
}

async function markPaid(orderId: string, info: { transactionCode?: string; status?: string }) {
  const paid = await getStore().update(orderId, (o, all) => {
    if (o.status !== "pending_payment" && o.status !== "payment_failed") return undefined; // déjà traitée
    const now = new Date();
    o.status = "paid";
    o.paidAt = now.toISOString();
    o.number = nextTicketNumber(all, now);
    o.payment.status = info.status ?? "PAID";
    if (info.transactionCode) o.payment.transactionCode = info.transactionCode;
    return o;
  });
  // Premier passage seulement (sinon `paid` est vide) : alerte de l'équipe, mail au client et envoi vers la caisse / l'imprimante si l'une est branchée
  if (!paid) return paid;
  // Après la réponse : les envois ne font attendre ni le client ni SumUp
  after(() => Promise.all([notifyNewOrder(paid), mailCustomer(paid, "received")]));
  return paid.test ? paid : pushToPos(paid);
}

/**
 * Interroge SumUp pour connaître le vrai statut du paiement.
 * Appelé par le navigateur après le widget ET par le webhook : on ne fait
 * jamais confiance à un « succès » côté client sans cette vérification.
 */
export async function syncPayment(orderId: string) {
  const order = await getStore().get(orderId);
  if (!order) throw new OrderError("Commande introuvable.", 404);
  if (order.payment.provider !== "sumup" || !order.payment.checkoutId) return order;
  if (order.status !== "pending_payment" && order.status !== "payment_failed") return order;

  const c = await getCheckout(order.payment.checkoutId);
  if (!checkoutMatches(order, c)) {
    console.error(`[sumup] checkout ${c.id} ne correspond pas à la commande ${order.id}`);
    return order;
  }
  if (c.status === "PAID") {
    const code = c.transaction_code ?? c.transactions?.find((t) => t.status === "SUCCESSFUL")?.transaction_code;
    return (await markPaid(order.id, { transactionCode: code, status: c.status })) ?? order;
  }
  if (c.status === "FAILED" || c.status === "EXPIRED") {
    return (
      (await getStore().update(order.id, (o) => {
        if (o.status !== "pending_payment") return undefined;
        o.status = c.status === "EXPIRED" ? "cancelled" : "payment_failed";
        o.payment.status = c.status;
        return o;
      })) ?? order
    );
  }
  return order;
}

/** Retrouve la commande liée à un checkout (webhook). */
export async function findByCheckoutId(checkoutId: string) {
  return (await getStore().list()).find((o) => o.payment.checkoutId === checkoutId);
}

/** Paiement simulé (uniquement en mode simulation, sans clés SumUp). */
export async function mockPay(orderId: string, outcome: "success" | "fail") {
  if (sumupMode() !== "mock") throw new OrderError("Simulation désactivée : SumUp est configuré.", 403);
  const order = await getStore().get(orderId);
  if (!order) throw new OrderError("Commande introuvable.", 404);
  if (outcome === "fail") {
    return (await getStore().update(orderId, (o) => (o.status === "pending_payment" ? { ...o, status: "payment_failed", payment: { ...o.payment, status: "FAILED" } } : undefined))) ?? order;
  }
  return (await markPaid(orderId, { transactionCode: `SIMU-${orderId.slice(-6).toUpperCase()}`, status: "PAID" })) ?? order;
}

/**
 * Commande d'essai (diagnostic) : directement payée, sans SumUp. Tout le reste est réel : ticket, alarme,
 * notifications, mails, suivi. Marquée « ESSAI » et jamais transmise à la caisse.
 */
export async function createTestOrder(baseUrl: string, email?: string) {
  const now = new Date();
  const { lines, total } = priceCart([
    { productId: "le-43-authentique", selections: { formule: ["menu"], boisson: ["coca"], supplements: ["cheddar"] }, quantity: 1 },
    { productId: "double-cheese", selections: { formule: ["seul"], supplements: [] }, quantity: 1 },
  ]);
  const order: Order = {
    id: newOrderId(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    status: "pending_payment",
    customer: { name: "Essai", phone: site.phone, email },
    pickup: { mode: "asap", at: new Date(now.getTime() + site.ordering.prepMinutes * 60_000).toISOString() },
    note: "ESSAI : ne pas préparer",
    lines,
    total,
    payment: { provider: "mock" },
    origin: baseUrl,
    test: true,
  };
  await getStore().insert(order);
  return (await markPaid(order.id, { status: "PAID" })) ?? order;
}

const KITCHEN_FLOW: Partial<Record<OrderStatus, OrderStatus[]>> = {
  paid: ["preparing", "ready", "cancelled"],
  preparing: ["ready", "paid", "cancelled"],
  ready: ["completed", "preparing"],
  completed: ["ready"],
};

export async function setKitchenStatus(orderId: string, status: OrderStatus) {
  let firstReady = false;
  const updated = await getStore().update(orderId, (o) => {
    if (!KITCHEN_FLOW[o.status]?.includes(status)) throw new OrderError(`Transition impossible (${o.status} → ${status}).`, 409);
    const now = new Date().toISOString();
    o.status = status;
    if (status === "preparing" && !o.acceptedAt) o.acceptedAt = now;
    // Un seul mail « prête », même si la cuisine revient en arrière puis valide à nouveau
    firstReady = status === "ready" && !o.readyAt;
    if (status === "ready") o.readyAt = now;
    if (status === "completed") o.completedAt = now;
    return o;
  });
  if (!updated) throw new OrderError("Commande introuvable.", 404);
  if (firstReady) after(() => mailCustomer(updated, "ready"));
  return updated;
}

/** Commandes visibles en cuisine : payées et pas encore terminées + terminées des 3 dernières heures. */
export async function kitchenOrders() {
  const all = await getStore().list();
  const since = Date.now() - 3 * 3_600_000;
  return all
    .filter(
      (o) =>
        ["paid", "preparing", "ready"].includes(o.status) ||
        ((o.status === "completed" || o.status === "cancelled") && o.paidAt && new Date(o.updatedAt).getTime() > since),
    )
    .sort((a, b) => (a.paidAt ?? a.createdAt).localeCompare(b.paidAt ?? b.createdAt));
}
