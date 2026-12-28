"use client";

import { useEffect, useRef, useState } from "react";
import { eur } from "@/lib/money";
import { isRealPayment, ticketNumber, type Order } from "@/lib/orders/types";
import { useDashboard } from "./DashboardShell";
import s from "./dashboard.module.css";

/**
 * Annule une commande (et rembourse si elle a été payée en ligne), ou rembourse seulement une commande déjà terminée.
 * Reste ouverte jusqu'au résultat : l'équipe doit savoir si l'argent est bien reparti.
 */
export function CancelDialog({ order, refundOnly = false, onClose, onDone }: { order: Order; refundOnly?: boolean; onClose: () => void; onDone?: () => void }) {
  const { reload } = useDashboard();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Figée à l'ouverture : la commande change d'état pendant qu'on la rembourse
  const [o] = useState(order);
  const pays = isRealPayment(o) && o.refund?.status !== "done";
  const n = ticketNumber(o.number);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const close = () => {
    if (busy) return;
    onClose();
    if (result) (onDone ?? reload)();
  };

  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/kitchen/orders/${o.id}${refundOnly ? "/refund" : ""}`, {
        method: refundOnly ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(refundOnly ? {} : { status: "cancelled" }),
      });
      const data = (await res.json().catch(() => ({}))) as { order?: Order; error?: string };
      if (res.ok && data.order) setResult(data.order);
      else setError(data.error || "Action impossible.");
    } catch {
      setError("Connexion perdue. Vérifie l'état de la commande avant de recommencer.");
    }
    setBusy(false);
  };

  const refunded = result?.refund?.status === "done";
  const failed = pays && result && !refunded;

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby="cancel-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      {result ? (
        <>
          <h2 id="cancel-title">{failed ? "Remboursement pas fait" : refundOnly ? "Client remboursé" : pays ? "Annulée et remboursée" : "Commande annulée"}</h2>
          <p role="status">
            {failed
              ? `${refundOnly ? "" : `La commande ${n} est annulée. `}${result.refund?.error ?? ""} Elle reste signalée dans Historique jusqu'à ce que ce soit réglé.`
              : refunded
                ? `${eur(result.refund!.amount)} repartent vers le moyen de paiement du client, sous quelques jours selon sa banque.`
                : `La commande ${n} est annulée. Rien à rembourser.`}
          </p>
          <div className={s.dialogActions}>
            {!refundOnly && !o.test && (
              <a className={s.secondary} href={`tel:${o.customer.phone.replace(/\s/g, "")}`}>
                Appeler {o.customer.name}
              </a>
            )}
            <button type="button" className={s.primary} onClick={close}>
              OK
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 id="cancel-title">{refundOnly ? `Rembourser la commande ${n}\u00a0?` : `Annuler la commande ${n}\u00a0?`}</h2>
          <p>
            {o.customer.name}, {eur(o.total)}. {pays ? "Le client est remboursé en entier par SumUp. On ne peut pas revenir en arrière." : "Aucun vrai paiement : rien à rembourser."}
          </p>
          {error && (
            <p className={s.red} role="alert">
              {error}
            </p>
          )}
          <div className={s.dialogActions}>
            <button type="button" className={s.secondary} onClick={close} disabled={busy}>
              Retour
            </button>
            <button type="button" className={s.destructive} onClick={go} disabled={busy}>
              {busy ? "En cours…" : refundOnly ? `Rembourser ${eur(o.total)}` : pays ? "Annuler et rembourser" : "Annuler la commande"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
