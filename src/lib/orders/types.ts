import type { PricedLine } from "@/lib/pricing";

export type OrderStatus =
  | "pending_payment" // créée, en attente du paiement SumUp
  | "paid" // payée → apparaît en cuisine (alarme)
  | "preparing" // acceptée par la cuisine
  | "ready" // prête à récupérer
  | "completed" // récupérée
  | "cancelled"
  | "payment_failed";

export type Order = {
  id: string;
  /** Numéro de ticket du jour, attribué au paiement (ex. 12 → « #012 ») */
  number?: number;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  customer: { name: string; phone: string; email?: string };
  pickup: { mode: "asap" | "slot"; at: string };
  note?: string;
  lines: PricedLine[];
  total: number;
  payment: {
    provider: "sumup" | "mock";
    checkoutId?: string;
    status?: string;
    transactionCode?: string;
  };
  /** Envoi de la commande vers une caisse / imprimante (voir src/lib/pos) : absent tant qu'aucune n'est branchée */
  pos?: { provider: string; status: "sent" | "failed"; attempts: number; at: string; externalId?: string; error?: string };
  /** Adresse du site au moment de la commande (liens dans les mails) */
  origin?: string;
  /** Commande simulée depuis le diagnostic : aucun paiement */
  test?: boolean;
  paidAt?: string;
  acceptedAt?: string;
  readyAt?: string;
  completedAt?: string;
};

/** Ce qu'on renvoie au client (page de suivi) : pas de téléphone ni d'email. */
export type PublicOrder = Pick<Order, "id" | "number" | "status" | "pickup" | "lines" | "total" | "createdAt" | "paidAt" | "readyAt"> & {
  firstName: string;
};

export function toPublicOrder(o: Order): PublicOrder {
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    pickup: o.pickup,
    lines: o.lines,
    total: o.total,
    createdAt: o.createdAt,
    paidAt: o.paidAt,
    readyAt: o.readyAt,
    firstName: o.customer.name.split(/\s+/)[0] ?? "",
  };
}

export function ticketNumber(n?: number) {
  return n ? `#${String(n).padStart(3, "0")}` : "—";
}
