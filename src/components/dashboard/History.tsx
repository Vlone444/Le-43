"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { addDays, formatDayKey, formatTime, serviceDay } from "@/lib/hours";
import { eur } from "@/lib/money";
import { canRefund, refundDue, ticketNumber, type Order } from "@/lib/orders/types";
import { printTicket } from "@/lib/ticket";
import { CancelDialog } from "./CancelDialog";
import { useDashboard } from "./DashboardShell";
import { Icon } from "./icons";
import { LineOptions } from "./LineOptions";
import s from "./dashboard.module.css";

type Day = { day: string; orders: Order[]; summary: { count: number; cancelled: number; average: number | null; refunded: number; total: number } };

const STATUS: Partial<Record<Order["status"], string>> = { paid: "Nouvelle", preparing: "En préparation", ready: "Prête", completed: "Récupérée", cancelled: "Annulée" };

/** Commandes payées, jour par jour (60 derniers jours), avec le total encaissé en ligne. */
export function History() {
  const { now, orders: live, reload } = useDashboard();
  const router = useRouter();
  const params = useSearchParams();
  const today = serviceDay(new Date(now));
  const oldest = addDays(today, -59);
  const asked = params.get("jour");
  const day = asked && /^\d{4}-\d\d-\d\d$/.test(asked) && asked <= today && asked >= oldest ? asked : today;
  const [data, setData] = useState<Day | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const res = await fetch(`/api/kitchen/history?jour=${day}`, { cache: "no-store", signal });
        if (res.status === 401) return router.refresh();
        if (!res.ok) throw new Error();
        setData(await res.json());
        setError(false);
      } catch {
        if (!signal?.aborted) setError(true);
      }
    },
    [day, router],
  );
  // Relit aussi la journée quand une commande change sur l'écran cuisine
  const stamp = live.reduce((m, o) => (o.updatedAt > m ? o.updatedAt : m), "");
  useEffect(() => {
    const c = new AbortController();
    load(c.signal);
    return () => c.abort();
  }, [load, stamp]);

  const go = (d: string) => router.replace(d === today ? "/cuisine/historique" : `/cuisine/historique?jour=${d}`, { scroll: false });
  const shown = data?.day === day ? data : null;

  return (
    <div className={s.narrow}>
      <h1 className={s.title}>Historique</h1>
      <div className={s.dayNav}>
        <button type="button" className={s.iconBtn} onClick={() => go(addDays(day, -1))} disabled={day <= oldest} aria-label="Jour précédent">
          <Icon name="back2" />
        </button>
        <label>
          <strong className={s.capital}>{day === today ? "Aujourd'hui" : day === addDays(today, -1) ? "Hier" : formatDayKey(day)}</strong>
          <small>{day >= addDays(today, -1) ? formatDayKey(day) : "Changer de jour"}</small>
          <input type="date" value={day} min={oldest} max={today} onChange={(e) => e.target.value && go(e.target.value)} aria-label="Choisir un jour" />
        </label>
        <button type="button" className={s.iconBtn} onClick={() => go(addDays(day, 1))} disabled={day >= today} aria-label="Jour suivant">
          <Icon name="chevron" />
        </button>
      </div>

      <section className={s.total} aria-label="Total du jour">
        <small>Encaissé en ligne</small>
        <b>{shown ? eur(shown.summary.total) : "…"}</b>
        <p>
          {!shown
            ? "Chargement…"
            : shown.summary.average === null
              ? "Aucune commande"
              : `${shown.summary.count} commande${shown.summary.count > 1 ? "s" : ""}, ${eur(shown.summary.average)} en moyenne`}
        </p>
        {shown && (shown.summary.cancelled > 0 || shown.summary.refunded > 0) && (
          <small>
            {[
              shown.summary.cancelled > 0 && `${shown.summary.cancelled} annulée${shown.summary.cancelled > 1 ? "s" : ""}`,
              shown.summary.refunded > 0 && `${eur(shown.summary.refunded)} remboursés, déjà retirés du total`,
            ]
              .filter(Boolean)
              .join(", ")}
          </small>
        )}
      </section>

      {error && (
        <p className={`${s.foot} ${s.red}`} role="alert">
          Historique illisible pour le moment.{" "}
          <button type="button" className={s.linkBtn} onClick={() => load()}>
            Réessayer
          </button>
        </p>
      )}
      {shown &&
        (shown.orders.length ? (
          <>
            <p className={`${s.foot} ${s.historyHint}`}>Touche une commande pour la voir, l&apos;imprimer ou la rembourser.</p>
            <ul className={`${s.group} ${s.historyList}`}>
              {shown.orders.map((o) => (
                <Row
                  key={o.id}
                  o={o}
                  onChange={() => {
                    load();
                    reload();
                  }}
                />
              ))}
            </ul>
          </>
        ) : (
          <p className={`${s.empty} ${s.historyList}`}>Aucune commande payée ce jour-là.</p>
        ))}
      <p className={s.foot}>Une journée va jusqu&apos;à 5 h du matin : la nuit compte avec le service du soir. Les commandes sont gardées 60 jours. Avant frais SumUp.</p>
    </div>
  );
}

function Row({ o, onChange }: { o: Order; onChange: () => void }) {
  const [open, setOpen] = useState(refundDue(o));
  const [refunding, setRefunding] = useState(false);
  const [busy, setBusy] = useState(false);
  const due = refundDue(o);
  // Encore en cuisine : rembourser l'annule aussi
  const inProgress = o.status === "paid" || o.status === "preparing" || o.status === "ready";
  const state = o.refund?.status === "done" ? (o.status === "cancelled" ? "Annulée et remboursée" : "Remboursée") : due ? "À rembourser" : STATUS[o.status];

  const markDone = async () => {
    if (!confirm(`Confirmer que ${eur(o.total)} ont déjà été remboursés dans SumUp ? Aucun argent ne sera renvoyé d'ici.`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/kitchen/orders/${o.id}/refund`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ manual: true }) });
      if (!res.ok) alert((await res.json().catch(() => ({}))).error || "Action impossible.");
    } catch {
      alert("Pas de connexion : rien n'a été enregistré.");
    }
    setBusy(false);
    onChange();
  };

  return (
    <li>
      <button type="button" className={s.cell} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={s.cellText}>
          <strong>
            {ticketNumber(o.number)} · {o.customer.name}
            {o.test && <em className={s.chip}>Essai</em>}
          </strong>
          <small className={due ? s.red : ""}>
            {formatTime(o.paidAt!)} · {state}
          </small>
        </span>
        <span className={`${s.value} ${o.refund?.status === "done" ? s.struck : ""}`}>{eur(o.total)}</span>
        <Icon name="chevron" size={16} />
      </button>
      {open && (
        <div className={s.detail}>
          <ul>
            {o.lines.map((l, i) => (
              <li key={i}>
                <span>
                  {l.quantity} × {l.name}
                  <LineOptions options={l.options} />
                </span>
                <span>{eur(l.total)}</span>
              </li>
            ))}
          </ul>
          {o.allergies && (
            <p className={s.allergy}>
              <b>Allergie</b> {o.allergies}
            </p>
          )}
          {o.note && <p className={s.note}>{o.note}</p>}
          <p>
            <small>
              Retrait {formatTime(o.pickup.at)} · <a href={`tel:${o.customer.phone.replace(/\s/g, "")}`}>{o.customer.phone}</a>
              {o.payment.transactionCode && ` · SumUp ${o.payment.transactionCode}`}
            </small>
          </p>
          {o.payment.provider === "mock" && <p><small>Commande d&apos;essai : aucun argent encaissé, rien à rembourser.</small></p>}
          {o.refund?.status === "failed" && <p className={s.red}>{o.refund.error}</p>}
          <div className={s.detailActions}>
            <button type="button" className={s.secondary} onClick={() => printTicket(o)}>
              <Icon name="print" />
              Imprimer
            </button>
            {canRefund(o) && (
              <button type="button" className={`${s.secondary} ${s.refund}`} disabled={busy} onClick={() => setRefunding(true)}>
                <Icon name="back" />
                {inProgress ? "Annuler et rembourser" : o.refund ? "Réessayer le remboursement" : `Rembourser ${eur(o.total)}`}
              </button>
            )}
            {due && (
              <button type="button" className={s.linkBtn} disabled={busy} onClick={markDone}>
                Déjà remboursé dans SumUp
              </button>
            )}
          </div>
        </div>
      )}
      {refunding && <CancelDialog order={o} refundOnly={!inProgress} onClose={() => setRefunding(false)} onDone={onChange} />}
    </li>
  );
}
