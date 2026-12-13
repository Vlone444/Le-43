"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OrderAlarm } from "@/lib/alarm";
import { formatTime } from "@/lib/hours";
import { eur } from "@/lib/money";
import { ticketNumber, type Order, type OrderStatus } from "@/lib/orders/types";
import { printTicket } from "@/lib/ticket";
import s from "./KitchenApp.module.css";

const POLL_MS = 4000;

export function KitchenApp({ initialAuthed }: { initialAuthed: boolean }) {
  const [authed, setAuthed] = useState(initialAuthed);
  return authed ? <Board onLogout={() => setAuthed(false)} /> : <PinPad onSuccess={() => setAuthed(true)} />;
}

/* ─── Code d'accès ─────────────────────────────────────────────────────── */

function PinPad({ onSuccess }: { onSuccess: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = useCallback(
    async (value: string) => {
      setBusy(true);
      setError(null);
      const res = await fetch("/api/kitchen/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: value }) });
      setBusy(false);
      if (res.ok) onSuccess();
      else {
        setError((await res.json().catch(() => ({}))).error || "Code incorrect.");
        setPin("");
      }
    },
    [onSuccess],
  );

  const press = (d: string) => {
    if (busy) return;
    const next = (pin + d).slice(0, 8);
    setPin(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setPin((p) => (p + e.key).slice(0, 8));
      else if (e.key === "Backspace") setPin((p) => p.slice(0, -1));
      else if (e.key === "Enter") send(pin);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pin, send]);

  return (
    <div className={s.pinWrap}>
      <div className={s.pinBox}>
        <p className={s.brand}>
          LE <span>43</span> · CUISINE
        </p>
        <div className={s.pinDots} aria-label={`${pin.length} chiffres saisis`}>
          {Array.from({ length: Math.max(4, pin.length) }).map((_, i) => (
            <span key={i} className={i < pin.length ? s.dotOn : ""} />
          ))}
        </div>
        {error && (
          <p className={s.pinError} role="alert">
            {error}
          </p>
        )}
        <div className={s.keys}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => press(d)}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Effacer">
            ⌫
          </button>
          <button type="button" onClick={() => press("0")}>
            0
          </button>
          <button type="button" className={s.ok} disabled={busy || pin.length < 4} onClick={() => send(pin)}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Tableau des commandes ────────────────────────────────────────────── */

function minutesFrom(iso: string, now: number) {
  return Math.round((new Date(iso).getTime() - now) / 60_000);
}

function Board({ onLogout }: { onLogout: () => void }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [mode, setMode] = useState<"live" | "mock">("mock");
  const [online, setOnline] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [soundOn, setSoundOn] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [autoPrint, setAutoPrint] = useState(false);
  const [flash, setFlash] = useState<Order | null>(null);
  const [showDone, setShowDone] = useState(false);
  const alarm = useRef<OrderAlarm | null>(null);
  const known = useRef<Set<string> | null>(null);
  const autoPrintRef = useRef(autoPrint);
  autoPrintRef.current = autoPrint;

  useEffect(() => {
    alarm.current = new OrderAlarm();
    try {
      setAutoPrint(localStorage.getItem("le43-autoprint") === "1");
      setSoundOn(localStorage.getItem("le43-sound") !== "0");
    } catch {}
    return () => alarm.current?.stop();
  }, []);

  // Écran toujours allumé (tablette en cuisine)
  useEffect(() => {
    if (!unlocked || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    const req = async () => {
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {}
    };
    req();
    const onVis = () => document.visibilityState === "visible" && req();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => {});
    };
  }, [unlocked]);

  const poll = useCallback(async () => {
    try {
      const res = await fetch("/api/kitchen/orders", { cache: "no-store" });
      if (res.status === 401) return onLogout();
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { orders: Order[]; mode: "live" | "mock" };
      setOnline(true);
      setMode(data.mode);
      setOrders(data.orders);
      // Détection des nouvelles commandes payées
      const ids = new Set(data.orders.map((o) => o.id));
      if (known.current) {
        const fresh = data.orders.filter((o) => o.status === "paid" && !known.current!.has(o.id));
        if (fresh.length) {
          setFlash(fresh[fresh.length - 1]);
          window.setTimeout(() => setFlash(null), 5000);
          if (autoPrintRef.current) fresh.forEach((o, i) => window.setTimeout(() => printTicket(o), i * 1500));
          if ("Notification" in window && Notification.permission === "granted" && document.visibilityState !== "visible") {
            new Notification(`Nouvelle commande ${ticketNumber(fresh[0].number)}`, { body: `${fresh[0].customer.name} — ${eur(fresh[0].total)}` });
          }
        }
      }
      known.current = ids;
    } catch {
      setOnline(false);
    }
  }, [onLogout]);

  useEffect(() => {
    poll();
    const t = window.setInterval(poll, POLL_MS);
    const c = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.clearInterval(t);
      window.clearInterval(c);
    };
  }, [poll]);

  const fresh = useMemo(() => orders.filter((o) => o.status === "paid"), [orders]);

  // L'alarme sonne tant qu'une commande n'est pas acceptée
  useEffect(() => {
    const a = alarm.current;
    if (!a) return;
    if (fresh.length && soundOn && unlocked) a.start();
    else a.stop();
    document.title = fresh.length ? `(${fresh.length}) NOUVELLE COMMANDE — Le 43` : "Cuisine — Le 43";
  }, [fresh.length, soundOn, unlocked]);

  const unlock = async () => {
    const ok = await alarm.current?.unlock();
    setUnlocked(!!ok);
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
  };

  const setStatus = async (o: Order, status: OrderStatus) => {
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status } : x)));
    const res = await fetch(`/api/kitchen/orders/${o.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (!res.ok) alert((await res.json().catch(() => ({}))).error || "Action impossible.");
    poll();
  };

  const logout = async () => {
    await fetch("/api/kitchen/logout", { method: "POST" });
    onLogout();
  };

  const cols: { key: OrderStatus; title: string }[] = [
    { key: "paid", title: "Nouvelles" },
    { key: "preparing", title: "En préparation" },
    { key: "ready", title: "Prêtes" },
  ];
  const done = orders.filter((o) => o.status === "completed" || o.status === "cancelled").reverse();

  return (
    <div className={`${s.board} ${fresh.length ? s.alert : ""}`}>
      <header className={s.top}>
        <p className={s.brand}>
          LE <span>43</span> · CUISINE
        </p>
        {mode === "mock" && <span className={s.mock}>Mode simulation</span>}
        <span className={`${s.net} ${online ? s.netOn : s.netOff}`}>{online ? "Connecté" : "Hors ligne — nouvelle tentative…"}</span>
        <span className={s.clock}>{formatTime(new Date(now))}</span>
        <div className={s.tools}>
          <button
            type="button"
            className={soundOn ? s.toolOn : ""}
            onClick={() => {
              setSoundOn((v) => {
                try {
                  localStorage.setItem("le43-sound", v ? "0" : "1");
                } catch {}
                return !v;
              });
            }}
          >
            {soundOn ? "🔔 Son" : "🔕 Muet"}
          </button>
          <button type="button" onClick={() => unlock().then(() => alarm.current?.ring())}>
            Tester l&apos;alarme
          </button>
          <button
            type="button"
            className={autoPrint ? s.toolOn : ""}
            onClick={() =>
              setAutoPrint((v) => {
                try {
                  localStorage.setItem("le43-autoprint", v ? "0" : "1");
                } catch {}
                return !v;
              })
            }
          >
            🖨 Auto {autoPrint ? "ON" : "OFF"}
          </button>
          <button type="button" onClick={logout}>
            Quitter
          </button>
        </div>
      </header>

      <div className={s.cols}>
        {cols.map((c) => {
          const list = orders.filter((o) => o.status === c.key);
          return (
            <section key={c.key} className={`${s.col} ${s[`col_${c.key}`]}`} aria-label={c.title}>
              <h2>
                {c.title} <span>{list.length}</span>
              </h2>
              <div className={s.list}>
                {list.length === 0 && <p className={s.none}>—</p>}
                {list.map((o) => (
                  <Ticket key={o.id} o={o} now={now} onStatus={setStatus} />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className={s.doneBar}>
        <button type="button" onClick={() => setShowDone((v) => !v)}>
          {showDone ? "Masquer" : "Voir"} les commandes terminées ({done.length})
        </button>
        {showDone && (
          <div className={s.doneList}>
            {done.map((o) => (
              <div key={o.id} className={s.doneItem}>
                <strong>{ticketNumber(o.number)}</strong> {o.customer.name} · {eur(o.total)} · {o.status === "cancelled" ? "annulée" : "récupérée"}
                {o.status === "completed" && (
                  <button type="button" onClick={() => setStatus(o, "ready")}>
                    ↩ Remettre en « prête »
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {!unlocked && (
        <button type="button" className={s.unlock} onClick={unlock}>
          <span className={s.unlockIcon}>🔔</span>
          <strong>Touchez l&apos;écran pour activer le son des commandes</strong>
          <small>Obligatoire à chaque ouverture de la page (règle des navigateurs). L&apos;écran restera allumé.</small>
        </button>
      )}

      {flash && (
        <div className={s.flash} role="alert" onClick={() => setFlash(null)}>
          <span>Nouvelle commande</span>
          <strong>{ticketNumber(flash.number)}</strong>
          <em>
            {flash.customer.name} · {eur(flash.total)}
          </em>
        </div>
      )}
    </div>
  );
}

function Ticket({ o, now, onStatus }: { o: Order; now: number; onStatus: (o: Order, s: OrderStatus) => void }) {
  const due = minutesFrom(o.pickup.at, now);
  const since = o.paidAt ? -minutesFrom(o.paidAt, now) : 0;
  const late = due < 0 && o.status !== "ready";
  return (
    <article className={`${s.ticket} ${o.status === "paid" ? s.ticketNew : ""}`}>
      <header className={s.tHead}>
        <strong className={s.num}>{ticketNumber(o.number)}</strong>
        <div className={s.when}>
          <span className={late ? s.late : due <= 5 ? s.soon : ""}>
            Retrait {o.pickup.mode === "asap" ? "~" : ""}
            {formatTime(o.pickup.at)}
          </span>
          <small>{late ? `en retard de ${-due} min` : `dans ${due} min`} · reçue il y a {since} min</small>
        </div>
      </header>
      <p className={s.cust}>
        {o.customer.name} · <a href={`tel:${o.customer.phone.replace(/\s/g, "")}`}>{o.customer.phone}</a>
      </p>
      <ul className={s.items}>
        {o.lines.map((l, i) => (
          <li key={i}>
            <b>{l.quantity}×</b>
            <div>
              {l.name}
              {l.options.length > 0 && <small>{l.options.join(" · ")}</small>}
            </div>
          </li>
        ))}
      </ul>
      {o.note && <p className={s.note}>📝 {o.note}</p>}
      <footer className={s.tFoot}>
        <span className={s.paid}>
          {eur(o.total)} · {o.payment.provider === "mock" ? "simulation" : "payé SumUp"}
        </span>
        <div className={s.actions}>
          <button type="button" className={s.ghost} onClick={() => printTicket(o)} aria-label="Imprimer le ticket">
            🖨
          </button>
          {o.status === "paid" && (
            <>
              <button
                type="button"
                className={s.ghost}
                onClick={() => confirm("Annuler cette commande ? Pensez à rembourser le client depuis SumUp.") && onStatus(o, "cancelled")}
              >
                Annuler
              </button>
              <button type="button" className={s.primary} onClick={() => onStatus(o, "preparing")}>
                Accepter
              </button>
            </>
          )}
          {o.status === "preparing" && (
            <button type="button" className={s.primary} onClick={() => onStatus(o, "ready")}>
              Prête ✓
            </button>
          )}
          {o.status === "ready" && (
            <>
              <button type="button" className={s.ghost} onClick={() => onStatus(o, "preparing")}>
                ↩
              </button>
              <button type="button" className={s.primary} onClick={() => onStatus(o, "completed")}>
                Récupérée
              </button>
            </>
          )}
        </div>
      </footer>
    </article>
  );
}
