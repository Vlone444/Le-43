"use client";

import { useState } from "react";
import { formatDayKey, formatTime, openStatus, serviceDay } from "@/lib/hours";
import { eur } from "@/lib/money";
import { canRefund, refundDue, ticketNumber, type Order, type OrderStatus } from "@/lib/orders/types";
import { isPaused } from "@/lib/shop/state";
import { CancelDialog } from "./CancelDialog";
import { useDashboard } from "./DashboardShell";
import { Icon } from "./icons";
import { TicketMenu } from "./TicketMenu";
import { LineOptions } from "./LineOptions";
import s from "./dashboard.module.css";

const COLS: { key: OrderStatus; title: string; empty: string }[] = [
  { key: "paid", title: "Nouvelles", empty: "Rien à accepter" },
  { key: "preparing", title: "En préparation", empty: "Rien en préparation" },
  { key: "ready", title: "Prêtes", empty: "Rien à remettre" },
];

const minutesFrom = (iso: string, now: number) => Math.round((new Date(iso).getTime() - now) / 60_000);

/** 45 → « 45 min », 80 → « 1 h 20 », plus de 24 h → « 2 j » */
function duration(min: number) {
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`;
  return `${Math.floor(min / 1440)} j`;
}

export function OrdersBoard() {
  const { orders, loaded, setStatus, shop, now } = useDashboard();
  const at = new Date(now);
  const active = orders.some((o) => COLS.some((c) => c.key === o.status));
  const [showDone, setShowDone] = useState(false);
  // Ouverte ici et non dans le ticket : il quitte sa colonne dès l'annulation, avant la réponse de SumUp
  const [cancelling, setCancelling] = useState<Order | null>(null);
  const done = orders.filter((o) => o.status === "completed" || o.status === "cancelled").reverse();

  return (
    <>
      <header className={s.pageHead}>
        <h1>Commandes</h1>
        <p suppressHydrationWarning>
          {formatDayKey(serviceDay(at)).replace(/^./, (c) => c.toUpperCase())}
          {loaded && ` · ${isPaused(shop, at) ? "Commandes en pause" : openStatus(at, shop.closedDays).label.replace("Ouvert · ", "Ouvert ").replace("Fermé · ", "Fermé, ")}`}
        </p>
      </header>

      {loaded && !active ? (
        <div className={s.calm}>
          <Icon name="orders" size={44} />
          <strong>Aucune commande en cours</strong>
          <p>La prochaine s&apos;affiche ici et fait sonner l&apos;appareil.</p>
        </div>
      ) : (
        <div className={s.cols}>
          {COLS.map((c) => {
            const list = orders.filter((o) => o.status === c.key);
            return (
              <section key={c.key} className={`${s.col} ${list.length ? "" : s.colNone}`} aria-label={c.title}>
                <h2>
                  {c.title}
                  <span>{list.length || ""}</span>
                </h2>
                {!list.length && <p className={s.colEmpty}>{loaded ? c.empty : "Chargement…"}</p>}
                {list.map((o) => (
                  <Ticket key={o.id} o={o} onCancel={() => setCancelling(o)} />
                ))}
              </section>
            );
          })}
        </div>
      )}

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
                      {eur(o.total)} · {o.status === "completed" ? (o.refund?.status === "done" ? "Remboursée" : "Récupérée") : o.refund?.status === "done" ? "Annulée et remboursée" : refundDue(o) ? "Annulée, à rembourser" : "Annulée"}
                    </small>
                  </div>
                  <TicketMenu o={o} onBack={o.status === "completed" ? () => setStatus(o, "ready") : undefined} onCancel={canRefund(o) ? () => setCancelling(o) : undefined} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {cancelling && <CancelDialog key={cancelling.id} order={cancelling} refundOnly={cancelling.status === "completed" || cancelling.status === "cancelled"} onClose={() => setCancelling(null)} />}
    </>
  );
}

function Ticket({ o, onCancel }: { o: Order; onCancel: () => void }) {
  const { now, setStatus } = useDashboard();
  const due = minutesFrom(o.pickup.at, now);
  const waiting = o.status !== "ready";
  const late = due < 0 && waiting;

  return (
    <article className={`${s.ticket} ${o.status === "paid" ? s.ticketNew : ""}`}>
      <header className={s.tHead}>
        <div>
          <strong className={s.num}>{ticketNumber(o.number)}</strong>
          <small className={s.who}>
            <b>{o.customer.name}</b> · {eur(o.total)}
            {o.payment.provider === "mock" && !o.test && " · Simulation"}
          </small>
        </div>
        <div className={s.when}>
          <strong className={late ? s.late : waiting && due <= 5 ? s.soon : ""}>
            {o.pickup.mode === "asap" ? "~" : ""}
            {formatTime(o.pickup.at)}
          </strong>
          <small>{late ? `en retard de ${duration(-due)}` : due >= 0 ? `dans ${duration(due)}` : "attend le client"}</small>
        </div>
      </header>

      {o.allergies && (
        <p className={s.allergy}>
          <b>Allergie</b> {o.allergies}
        </p>
      )}
      <ul className={s.items}>
        {o.lines.map((l, i) => (
          <li key={i}>
            <b className={l.quantity > 1 ? s.many : ""}>{l.quantity}</b>
            <div>
              {l.name}
              <LineOptions options={l.options} />
            </div>
          </li>
        ))}
      </ul>
      {o.note && <p className={s.note}>{o.note}</p>}

      <footer className={s.actions}>
        <TicketMenu o={o} onBack={o.status === "ready" ? () => setStatus(o, "preparing") : undefined} onCancel={onCancel} />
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
          <button type="button" className={s.secondary} onClick={() => setStatus(o, "completed")}>
            Récupérée
          </button>
        )}
      </footer>
    </article>
  );
}
