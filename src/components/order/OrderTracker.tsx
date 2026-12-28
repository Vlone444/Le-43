"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { fullAddress, mapsDirectionsUrl, site } from "@/content/site";
import { formatTime } from "@/lib/hours";
import { eur } from "@/lib/money";
import type { PublicOrder } from "@/lib/orders/types";
import { ticketNumber } from "@/lib/orders/types";
import s from "./OrderTracker.module.css";

const STEPS = [
  { key: "paid", label: "Reçue" },
  { key: "preparing", label: "En préparation" },
  { key: "ready", label: "Prête" },
  { key: "completed", label: "Récupérée" },
] as const;

const STEP_INDEX: Record<string, number> = { paid: 0, preparing: 1, ready: 2, completed: 3 };

/** Commande partie au paiement depuis cet appareil : son panier est vidé dès qu'elle est payée. */
export const PENDING_ORDER_KEY = "le43-pending-order";

export function OrderTracker({ id }: { id: string }) {
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let stop = false;
    let timer = 0;
    let first = true;
    const load = async () => {
      try {
        // Au premier chargement d'une commande en attente (retour 3-D Secure), on fait revérifier le paiement
        const res = first ? await fetch(`/api/orders/${id}/verify`, { method: "POST" }) : await fetch(`/api/orders/${id}`, { cache: "no-store" });
        first = false;
        if (res.status === 404) return setNotFound(true);
        if (res.ok) setOrder(await res.json());
      } catch {}
      if (!stop) timer = window.setTimeout(load, 5000);
    };
    load();
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [id]);

  const { ready: cartReady, clear } = useCart();
  const isPaid = !!order && order.status in STEP_INDEX;
  useEffect(() => {
    if (!cartReady || !isPaid) return;
    try {
      if (localStorage.getItem(PENDING_ORDER_KEY) !== id) return;
      localStorage.removeItem(PENDING_ORDER_KEY);
    } catch {
      return;
    }
    clear();
  }, [cartReady, isPaid, id, clear]);

  if (notFound) {
    return (
      <div className={s.page}>
        <div className={`${s.sheet} ${s.center}`}>
          <StateIcon kind="fail" />
          <h1 className={s.title}>Commande introuvable</h1>
          <p className={s.lead}>Le lien est peut-être incomplet. Tu peux repartir de la carte.</p>
          <Link href="/commander" className={s.cta}>
            Retour à la carte
          </Link>
        </div>
      </div>
    );
  }
  if (!order) {
    return (
      <div className={s.page}>
        <div className={`${s.sheet} ${s.center}`} role="status">
          <StateIcon kind="wait" />
          <p className={s.lead}>Chargement de ta commande…</p>
        </div>
      </div>
    );
  }

  const step = STEP_INDEX[order.status] ?? -1;
  const failed = order.status === "payment_failed" || order.status === "cancelled";
  const pending = order.status === "pending_payment";

  return (
    <div className={s.page}>
      <div className={s.sheet}>
        <div className={s.head}>
          {pending && (
            <>
              <StateIcon kind="wait" />
              <p className={s.step}>Paiement en cours</p>
              <h1 className={s.title}>On vérifie ton paiement…</h1>
              <p className={s.lead}>Ça ne prend que quelques secondes. Ne ferme pas cette page.</p>
            </>
          )}
          {failed && (
            <>
              <StateIcon kind="fail" />
              <p className={s.step}>Oups</p>
              <h1 className={s.title}>{order.status === "cancelled" ? "Commande annulée" : "Paiement refusé"}</h1>
              {order.refund ? (
                <p className={s.lead}>
                  {order.refund.done ? (
                    <>
                      Désolé, le restaurant a dû annuler ta commande. Tu es remboursé de <strong>{eur(order.refund.amount)}</strong> sur le moyen de paiement utilisé, sous quelques jours selon ta banque.
                    </>
                  ) : (
                    <>
                      Désolé, le restaurant a dû annuler ta commande et s&apos;occupe de te rembourser {eur(order.refund.amount)}. Une question ? Appelle le <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>.
                    </>
                  )}
                </p>
              ) : (
                <p className={s.lead}>Aucun montant n&apos;a été débité pour cette commande. Tu peux réessayer depuis la carte.</p>
              )}
              <Link href="/commander" className={s.cta}>
                Revenir à la carte
              </Link>
            </>
          )}
          {step >= 0 && (
            <>
              <StateIcon kind={order.status === "paid" || order.status === "preparing" ? "ok" : "ready"} />
              <p className={s.step}>Merci {order.firstName} !</p>
              <h1 className={s.title}>
                {order.status === "ready" ? "C'est prêt !" : order.status === "completed" ? "Bon appétit !" : order.status === "preparing" ? "On prépare ta commande" : "Commande reçue"}
              </h1>
              <div className={s.ticket}>
                <span>Ton numéro</span>
                <strong>{ticketNumber(order.number)}</strong>
              </div>
              <p className={s.lead}>
                Retrait {order.pickup.mode === "asap" ? "prévu vers" : "à"} <strong>{formatTime(order.pickup.at)}</strong> au comptoir. Donne ton numéro ou ton nom.
              </p>
            </>
          )}
        </div>

        {step >= 0 && (
          <ol className={s.steps} aria-label="Suivi de la commande">
            {STEPS.map((st, i) => (
              <li key={st.key} className={`${i <= step ? s.done : ""} ${i === step ? s.current : ""}`} aria-current={i === step ? "step" : undefined}>
                <span className={s.dot}>{i < step || (i === step && step === STEPS.length - 1) ? <Check /> : null}</span>
                {st.label}
              </li>
            ))}
            <span className={s.bar} style={{ ["--p" as string]: `${(Math.max(0, step) / (STEPS.length - 1)) * 100}%` }} aria-hidden="true" />
          </ol>
        )}
      </div>

      <div className={s.grid}>
        <section className={s.sheet} aria-labelledby="recap-title">
          <h2 id="recap-title" className={s.h2}>
            Récapitulatif
          </h2>
          <ul className={s.lines}>
            {order.lines.map((l, i) => (
              <li key={i}>
                <div>
                  <strong>
                    {l.quantity} × {l.name}
                  </strong>
                  {l.options.length > 0 && <span>{l.options.join(" · ")}</span>}
                </div>
                <em>{eur(l.total)}</em>
              </li>
            ))}
          </ul>
          <div className={s.total}>
            <span>{failed || pending ? "Total" : "Total payé"}</span>
            <strong>{eur(order.total)}</strong>
          </div>
        </section>
        <section className={s.sheet} aria-labelledby="where-title">
          <h2 id="where-title" className={s.h2}>
            Où récupérer
          </h2>
          <p className={s.addr}>
            <strong>Le 43</strong>
            <br />
            {fullAddress}
          </p>
          <a className={s.ghost} href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer">
            <Pin />
            Itinéraire
          </a>
          <p className={s.small}>Cette page se met à jour toute seule. Garde-la ouverte pour savoir quand c&apos;est prêt.</p>
        </section>
      </div>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function Pin() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

/** Pastille d'état en tête de page : validé, prêt, en attente ou échec. */
function StateIcon({ kind }: { kind: "ok" | "ready" | "wait" | "fail" }) {
  return (
    <span className={`${s.icon} ${s[kind]}`} aria-hidden="true">
      {kind === "wait" ? (
        <span className={s.spin} />
      ) : (
        <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          {kind === "fail" ? <path d="M7 7l10 10M17 7 7 17" /> : <path d="m5 12.5 4.5 4.5L19 7.5" />}
        </svg>
      )}
    </span>
  );
}
