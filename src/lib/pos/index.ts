/**
 * Branchement d'une caisse ou d'une imprimante de cuisine (prêt, pas encore utilisé).
 *
 * Quand une commande vient d'être payée, `pushToPos` l'envoie au système choisi par la
 * variable POS_PROVIDER. Par défaut (« none ») il ne se passe rien et l'écran cuisine
 * (/cuisine) reste la source de vérité. Un échec d'envoi n'empêche jamais la commande
 * d'arriver en cuisine : il est seulement noté sur la commande (`order.pos`).
 *
 * Pour brancher un nouveau système (ex. API de la nouvelle caisse SumUp) :
 *   1. écrire un adaptateur qui respecte `PosAdapter` (un fichier dans ce dossier) ;
 *   2. l'ajouter à `ADAPTERS` ci-dessous ;
 *   3. définir POS_PROVIDER=<son id> (et ses clés) dans les secrets Cloudflare.
 */
import "server-only";
import { getStore } from "@/lib/orders/store";
import type { Order } from "@/lib/orders/types";

export type PosResult = { ok: true; externalId?: string } | { ok: false; error: string };

export interface PosAdapter {
  /** Identifiant utilisé dans POS_PROVIDER */
  readonly id: string;
  /** Les clés nécessaires sont-elles présentes ? */
  isConfigured(): boolean;
  /** Envoie une commande payée. Ne doit jamais lever d'exception : renvoyer { ok: false }. */
  pushOrder(order: Order): Promise<PosResult>;
}

/** Adaptateur de test : écrit la commande dans les journaux du serveur. */
const logAdapter: PosAdapter = {
  id: "log",
  isConfigured: () => true,
  async pushOrder(order) {
    const lines = order.lines.map((l) => `${l.quantity}× ${l.name} [${l.options.join(", ")}]`).join(" | ");
    console.log(`[pos:log] commande #${order.number} ${order.customer.name} — ${lines}`);
    return { ok: true, externalId: order.id };
  },
};

/**
 * Emplacement de la caisse SumUp (API « External Sale » de la nouvelle Caisse SumUp, accès à demander à SumUp).
 * À écrire quand l'accès sera accordé : CreateSale à l'encaissement, UpdateSaleStatus aux changements d'état.
 */
const sumupPosAdapter: PosAdapter = {
  id: "sumup-pos",
  isConfigured: () => Boolean(process.env.SUMUP_POS_VENDOR_ID),
  async pushOrder() {
    return { ok: false, error: "Branchement à la caisse SumUp pas encore écrit." };
  },
};

const ADAPTERS: PosAdapter[] = [logAdapter, sumupPosAdapter];

export function getPos(): PosAdapter | null {
  const id = (process.env.POS_PROVIDER ?? "none").trim();
  if (!id || id === "none") return null;
  return ADAPTERS.find((a) => a.id === id) ?? null;
}

const TIMEOUT_MS = 8_000;

/** Envoie la commande au système branché et note le résultat sur la commande. Ne lève jamais d'exception. */
export async function pushToPos(order: Order): Promise<Order> {
  const pos = getPos();
  if (!pos) return order;
  let result: PosResult;
  try {
    result = await Promise.race([
      pos.isConfigured() ? pos.pushOrder(order) : Promise.resolve<PosResult>({ ok: false, error: "Clés du système non configurées." }),
      new Promise<PosResult>((resolve) => setTimeout(() => resolve({ ok: false, error: "Délai dépassé." }), TIMEOUT_MS)),
    ]);
  } catch (e) {
    result = { ok: false, error: (e as Error).message };
  }
  if (!result.ok) console.error(`[pos:${pos.id}] échec pour ${order.id} : ${result.error}`);
  try {
    const updated = await getStore().update(order.id, (o) => {
      o.pos = {
        provider: pos.id,
        status: result.ok ? "sent" : "failed",
        attempts: (o.pos?.attempts ?? 0) + 1,
        at: new Date().toISOString(),
        ...(result.ok ? { externalId: result.externalId } : { error: result.error.slice(0, 200) }),
      };
      return o;
    });
    return updated ?? order;
  } catch (e) {
    console.error("[pos] enregistrement du résultat impossible :", e);
    return order;
  }
}
