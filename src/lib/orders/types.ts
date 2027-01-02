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
  /** Allergènes signalés par le client (donnée de santé : ne pas l'envoyer dans les alertes) */
  allergies?: string;
  lines: PricedLine[];
  total: number;
  payment: {
    provider: "sumup" | "mock";
    checkoutId?: string;
    status?: string;
    transactionCode?: string;
    /** Identifiant de la transaction SumUp, nécessaire pour rembourser */
    transactionId?: string;
  };
  /** Remboursement d'une commande annulée (absent : jamais demandé) */
  refund?: {
    /** pending : demande en cours ; failed : refusé ou incertain, à reprendre ; done : remboursé */
    status: "pending" | "done" | "failed";
    amount: number;
    at: string;
    /** Fait à la main dans SumUp, puis noté ici */
    manual?: boolean;
    error?: string;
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
  cancelledAt?: string;
};

/** Commande réellement encaissée (ni essai, ni simulation) */
export const isRealPayment = (o: Order) => !!o.paidAt && !o.test && o.payment.provider === "sumup";

/** Annulée alors que le client a payé, et pas encore remboursée */
export const refundDue = (o: Order) => o.status === "cancelled" && isRealPayment(o) && o.refund?.status !== "done";

/** Payée en vrai et pas encore remboursée, où qu'elle en soit */
export const canRefund = (o: Order) => isRealPayment(o) && o.refund?.status !== "done";

/** Ce qu'on renvoie au client (page de suivi) : pas de téléphone ni d'email. */
export type PublicOrder = Pick<Order, "id" | "number" | "status" | "pickup" | "lines" | "total" | "createdAt" | "paidAt" | "readyAt"> & {
  firstName: string;
  /** Commande annulée après paiement : où en est le remboursement */
  refund?: { done: boolean; amount: number };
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
    ...(isRealPayment(o) && (o.status === "cancelled" || o.refund) ? { refund: { done: o.refund?.status === "done", amount: o.refund?.amount ?? o.total } } : {}),
    firstName: o.customer.name.split(/\s+/)[0] ?? "",
  };
}

export function ticketNumber(n?: number) {
  return n ? `#${String(n).padStart(3, "0")}` : "—";
}
