"use client";

import { useState } from "react";
import { formatTime } from "@/lib/hours";
import { eur } from "@/lib/money";
import { refundDue, ticketNumber, type Order, type OrderStatus } from "@/lib/orders/types";
import { printTicket } from "@/lib/ticket";
import { CancelDialog } from "./CancelDialog";
import { useDashboard } from "./DashboardShell";
import { Icon } from "./icons";
import { PauseBar } from "./PauseBar";
import s from "./dashboard.module.css";

const COLS: { key: OrderStatus; title: string; empty: string; dot: string }[] = [
  { key: "paid", title: "Nouvelles", empty: "Aucune nouvelle commande", dot: s.blue },
  { key: "preparing", title: "En préparation", empty: "Rien en préparation", dot: s.orange },
  { key: "ready", title: "Prêtes", empty: "Aucune commande à remettre", dot: s.green },
];

const minutesFrom = (iso: string, now: number) => Math.round((new Date(iso).getTime() - now) / 60_000);

/** 45 → « 45 min », 80 → « 1 h 20 », plus de 24 h → « 2 j » */
function duration(min: number) {
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`;
  return `${Math.floor(min / 1440)} j`;
}

export function OrdersBoard() {
  const { orders, loaded, setStatus } = useDashboard();
  const [showDone, setShowDone] = useState(false);
  // Ouverte ici et non dans le ticket : il quitte sa colonne dès l'annulation, avant la réponse de SumUp
  const [cancelling, setCancelling] = useState<Order | null>(null);
  const done = orders.filter((o) => o.status === "completed" || o.status === "cancelled").reverse();

  return (
    <>
      <h1 className="sr-only">Commandes</h1>
      <PauseBar />
      <div className={s.cols}>
        {COLS.map((c) => {
          const list = orders.filter((o) => o.status === c.key);
          return (
            <section key={c.key} className={s.col} aria-label={c.title}>
              <h2>
                <i className={c.dot} aria-hidden="true" />
                {c.title}
                <span>{list.length}</span>
              </h2>
              {list.length === 0 && <p className={s.empty}>{loaded ? c.empty : "Chargement…"}</p>}
              {list.map((o) => (
                <Ticket key={o.id} o={o} onCancel={() => setCancelling(o)} />
              ))}
            </section>
          );
        })}
      </div>

      {done.length > 0 && (
        <section className={s.done}>
          <button type="button" className={s.disclosure} onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
            Terminées récemment <span>{done.length}</span>
            <Icon name="chevron" size={16} />
          </button>
          {showDone && (
            <ul className={s.group}>
              {done.map((o) => (
                <li key={o.id} className={s.cell}>
                  <div className={s.cellText}>
                    <strong>
                      {ticketNumber(o.number)} · {o.customer.name}
                    </strong>
                    <small>
                      {eur(o.total)} · {o.status === "completed" ? "Récupérée" : o.refund?.status === "done" ? "Annulée et remboursée" : refundDue(o) ? "Annulée, à rembourser" : "Annulée"}
                    </small>
                  </div>
                  {o.status === "completed" && (
                    <button type="button" className={s.linkBtn} onClick={() => setStatus(o, "ready")}>
                      Remettre en « Prêtes »
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {cancelling && <CancelDialog key={cancelling.id} order={cancelling} onClose={() => setCancelling(null)} />}
    </>
  );
}

function Ticket({ o, onCancel }: { o: Order; onCancel: () => void }) {
  const { now, setStatus } = useDashboard();
  const due = minutesFrom(o.pickup.at, now);
  const since = o.paidAt ? Math.max(0, -minutesFrom(o.paidAt, now)) : 0;
  const waiting = o.status !== "ready";
  const late = due < 0 && waiting;

  return (
    <article className={`${s.ticket} ${o.status === "paid" ? s.ticketNew : ""}`}>
      <header className={s.tHead}>
        <strong className={s.num}>{ticketNumber(o.number)}</strong>
        <div className={s.when}>
          <strong className={late ? s.late : waiting && due <= 5 ? s.soon : ""}>
            {o.pickup.mode === "asap" ? "~" : ""}
            {formatTime(o.pickup.at)}
          </strong>
          <small>{late ? `En retard de ${duration(-due)}` : due >= 0 ? `Dans ${duration(due)}` : "Attend le client"}</small>
        </div>
      </header>

      <ul className={s.items}>
        {o.lines.map((l, i) => (
          <li key={i}>
            <b>{l.quantity}</b>
            <div>
              {l.name}
              {l.options.length > 0 && <small>{l.options.join(" · ")}</small>}
            </div>
          </li>
        ))}
      </ul>
      {o.note && <p className={s.note}>{o.note}</p>}

      <div className={s.meta}>
        <p>
          <strong>{o.customer.name}</strong>
          <small>
            {eur(o.total)} · {o.payment.provider === "mock" ? "Simulation" : "Payée"} · reçue il y a {duration(since)}
          </small>
        </p>
        <a className={s.iconBtn} href={`tel:${o.customer.phone.replace(/\s/g, "")}`} aria-label={`Appeler ${o.customer.name} au ${o.customer.phone}`}>
          <Icon name="phone" />
        </a>
        <button type="button" className={s.iconBtn} onClick={() => printTicket(o)} aria-label="Imprimer le ticket">
          <Icon name="print" />
        </button>
      </div>

      <footer className={s.actions}>
        {o.status !== "ready" && (
          <button type="button" className={s.danger} onClick={onCancel}>
            Annuler
          </button>
        )}
        {o.status === "paid" && (
          <button type="button" className={s.primary} onClick={() => setStatus(o, "preparing")}>
            Accepter
          </button>
        )}
        {o.status === "preparing" && (
          <button type="button" className={s.primary} onClick={() => setStatus(o, "ready")}>
            Commande prête
          </button>
        )}
        {o.status === "ready" && (
          <>
            <button type="button" className={s.secondary} onClick={() => setStatus(o, "preparing")} aria-label="Remettre en préparation">
              <Icon name="back" />
            </button>
            <button type="button" className={s.primary} onClick={() => setStatus(o, "completed")}>
              Récupérée
            </button>
          </>
        )}
      </footer>
      {o.status === "ready" && (
        <button type="button" className={`${s.linkBtn} ${s.red} ${s.cancelLate}`} onClick={onCancel}>
          Annuler la commande
        </button>
      )}
    </article>
  );
}
