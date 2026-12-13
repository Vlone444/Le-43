"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NeonCrown } from "@/components/neon/NeonIcons";
import { fullAddress, mapsDirectionsUrl } from "@/content/site";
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

  if (notFound) {
    return (
      <div className={s.center}>
        <h1 className={s.big}>Commande introuvable</h1>
        <Link href="/commander" className="btn btn-primary">
          Retour à la carte
        </Link>
      </div>
    );
  }
  if (!order) return <div className={s.center}>Chargement…</div>;

  const step = STEP_INDEX[order.status] ?? -1;
  const failed = order.status === "payment_failed" || order.status === "cancelled";

  return (
    <div className={s.wrap}>
      <div className={s.hero}>
        <div className="draw-now">
          <NeonCrown className={s.crown} tone={2} />
        </div>
        {order.status === "pending_payment" && (
          <>
            <p className="eyebrow">Paiement en cours</p>
            <h1 className={s.big}>On vérifie ton paiement…</h1>
            <p className={s.lead}>Ça ne prend que quelques secondes. Ne ferme pas cette page.</p>
          </>
        )}
        {failed && (
          <>
            <p className="eyebrow">Oups</p>
            <h1 className={s.big}>{order.status === "cancelled" ? "Commande annulée" : "Paiement refusé"}</h1>
            <p className={s.lead}>Aucun montant n&apos;a été débité pour cette commande. Tu peux réessayer depuis la carte.</p>
            <Link href="/commander" className="btn btn-primary">
              Revenir à la carte
            </Link>
          </>
        )}
        {step >= 0 && (
          <>
            <p className="eyebrow">Merci {order.firstName} !</p>
            <h1 className={s.big}>
              {order.status === "ready" ? (
                <>
                  C&apos;est <span className="script neon-text-2">prêt&nbsp;!</span>
                </>
              ) : order.status === "completed" ? (
                <>
                  Bon <span className="script neon-text-2">appétit&nbsp;!</span>
                </>
              ) : (
                <>
                  Commande <span className="script neon-text-1">reçue</span>
                </>
              )}
            </h1>
            <div className={s.ticket}>
              <span>Ton numéro</span>
              <strong>{ticketNumber(order.number)}</strong>
            </div>
            <p className={s.lead}>
              Retrait {order.pickup.mode === "asap" ? "prévu vers" : "à"} <strong>{formatTime(order.pickup.at)}</strong> au comptoir — donne ton numéro ou ton nom.
            </p>
          </>
        )}
      </div>

      {step >= 0 && (
        <ol className={s.steps} aria-label="Suivi de la commande">
          {STEPS.map((st, i) => (
            <li key={st.key} className={`${i <= step ? s.done : ""} ${i === step ? s.current : ""}`} aria-current={i === step ? "step" : undefined}>
              <span className={s.dot} />
              {st.label}
            </li>
          ))}
          <span className={s.bar} style={{ ["--p" as string]: `${(Math.max(0, step) / (STEPS.length - 1)) * 100}%` }} aria-hidden="true" />
        </ol>
      )}

      <div className={s.grid}>
        <section className={s.box} aria-labelledby="recap-title">
          <h2 id="recap-title">Récapitulatif</h2>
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
            <span>Total payé</span>
            <strong>{eur(order.total)}</strong>
          </div>
        </section>
        <section className={s.box} aria-labelledby="where-title">
          <h2 id="where-title">Où récupérer</h2>
          <p className={s.addr}>Le 43 — {fullAddress}</p>
          <a className="btn btn-ghost btn-sm" href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer">
            Itinéraire
          </a>
          <p className={s.small}>Cette page se met à jour toute seule. Garde-la ouverte pour savoir quand c&apos;est prêt.</p>
        </section>
      </div>
    </div>
  );
}
