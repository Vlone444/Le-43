"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { OrderAlarm } from "@/lib/alarm";
import { formatTime } from "@/lib/hours";
import { eur } from "@/lib/money";
import { ticketNumber, type Order, type OrderStatus } from "@/lib/orders/types";
import { printTicket } from "@/lib/ticket";
import { Icon } from "./icons";
import s from "./dashboard.module.css";

const POLL_MS = 4000;

type Dashboard = {
  orders: Order[];
  loaded: boolean;
  online: boolean;
  now: number;
  soundOn: boolean;
  autoPrint: boolean;
  toggleSound: () => void;
  toggleAutoPrint: () => void;
  testAlarm: () => void;
  setStatus: (o: Order, status: OrderStatus) => void;
  logout: () => void;
};

const Ctx = createContext<Dashboard | null>(null);

export function useDashboard() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDashboard doit être utilisé dans <DashboardShell>");
  return v;
}

const TABS = [
  { href: "/cuisine", label: "Commandes", icon: "orders" },
  { href: "/cuisine/reglages", label: "Réglages", icon: "settings" },
  { href: "/cuisine/diagnostic", label: "Diagnostic", icon: "pulse" },
] as const;

/**
 * Cadre commun à tout le tableau de bord. La réception des commandes et l'alarme vivent ici,
 * pas dans la page « Commandes » : ça sonne aussi quand on est sur les réglages ou le diagnostic.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState<"live" | "mock" | null>(null);
  const [online, setOnline] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [soundOn, setSoundOn] = useState(true);
  const [autoPrint, setAutoPrint] = useState(false);
  const [unlocked, setUnlocked] = useState(true); // évite un clignotement : vérifié au montage
  const [flash, setFlash] = useState<Order | null>(null);
  const alarm = useRef<OrderAlarm | null>(null);
  const known = useRef<Set<string> | null>(null);
  const autoPrintRef = useRef(autoPrint);

  useEffect(() => {
    autoPrintRef.current = autoPrint;
  }, [autoPrint]);

  const unlock = useCallback(async () => {
    const ok = await alarm.current?.unlock().catch(() => false);
    setUnlocked(!!ok);
  }, []);

  useEffect(() => {
    alarm.current = new OrderAlarm();
    try {
      setAutoPrint(localStorage.getItem("le43-autoprint") === "1");
      setSoundOn(localStorage.getItem("le43-sound") !== "0");
    } catch {}
    // Les navigateurs exigent un geste avant de jouer un son : la saisie du code en est un ;
    // sinon (page rouverte, session gardée) n'importe quel appui sur l'écran suffit.
    if (navigator.userActivation?.hasBeenActive) unlock();
    else setUnlocked(false);
    const onTouch = () => {
      if (!alarm.current?.unlocked) unlock();
    };
    window.addEventListener("click", onTouch);
    return () => {
      window.removeEventListener("click", onTouch);
      alarm.current?.stop();
    };
  }, [unlock]);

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
      if (res.status === 401) return router.refresh(); // session expirée → code d'accès
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { orders: Order[]; mode: "live" | "mock" };
      setOnline(true);
      setLoaded(true);
      setMode(data.mode);
      setOrders(data.orders);
      const ids = new Set(data.orders.map((o) => o.id));
      if (known.current) {
        const fresh = data.orders.filter((o) => o.status === "paid" && !known.current!.has(o.id));
        if (fresh.length) {
          setFlash(fresh[fresh.length - 1]);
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
  }, [router]);

  useEffect(() => {
    poll();
    const t = window.setInterval(poll, POLL_MS);
    const c = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      window.clearInterval(t);
      window.clearInterval(c);
    };
  }, [poll]);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 6000);
    return () => window.clearTimeout(t);
  }, [flash]);

  const fresh = orders.filter((o) => o.status === "paid").length;

  // L'alarme sonne tant qu'une commande n'est pas acceptée
  useEffect(() => {
    const a = alarm.current;
    if (!a) return;
    if (fresh && soundOn && unlocked) a.start();
    else a.stop();
  }, [fresh, soundOn, unlocked]);

  useEffect(() => {
    document.title = fresh ? `(${fresh}) Nouvelle commande — Le 43` : "Dashboard — Le 43";
  }, [fresh, pathname]);

  const setStatus = useCallback(
    async (o: Order, status: OrderStatus) => {
      setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status } : x)));
      try {
        const res = await fetch(`/api/kitchen/orders/${o.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
        if (!res.ok) alert((await res.json().catch(() => ({}))).error || "Action impossible.");
      } catch {
        alert("Pas de connexion : l'action n'a pas été enregistrée.");
      }
      poll();
    },
    [poll],
  );

  const value = useMemo<Dashboard>(() => {
    const store = (key: string, v: boolean) => {
      try {
        localStorage.setItem(key, v ? "1" : "0");
      } catch {}
    };
    return {
      orders,
      loaded,
      online,
      now,
      soundOn,
      autoPrint,
      toggleSound: () => {
        store("le43-sound", !soundOn);
        setSoundOn(!soundOn);
      },
      toggleAutoPrint: () => {
        store("le43-autoprint", !autoPrint);
        setAutoPrint(!autoPrint);
      },
      testAlarm: () => unlock().then(() => alarm.current?.ring()),
      setStatus,
      logout: async () => {
        await fetch("/api/kitchen/logout", { method: "POST" }).catch(() => {});
        router.refresh();
      },
    };
  }, [orders, loaded, online, now, soundOn, autoPrint, unlock, setStatus, router]);

  return (
    <Ctx.Provider value={value}>
      <header className={s.bar}>
        <Link href="/" className={s.home} aria-label="Retour au site du 43">
          Le 43
        </Link>
        <nav className={s.tabs} aria-label="Dashboard">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className={s.tab} aria-current={pathname === t.href ? "page" : undefined}>
              <Icon name={t.icon} />
              <span>{t.label}</span>
              {t.href === "/cuisine" && fresh > 0 && (
                <em className={s.badge} aria-label={`${fresh} nouvelle(s)`}>
                  {fresh}
                </em>
              )}
            </Link>
          ))}
        </nav>
        <div className={s.status}>
          {mode === "mock" && <span className={s.mock}>Simulation</span>}
          <span className={online ? s.netOn : s.netOff} role="status">
            {online ? "Connecté" : "Hors ligne"}
          </span>
          <time className={s.clock} suppressHydrationWarning>
            {formatTime(new Date(now))}
          </time>
          <button type="button" className={`${s.iconBtn} ${soundOn ? "" : s.muted}`} onClick={value.toggleSound} aria-pressed={soundOn} aria-label={soundOn ? "Couper le son" : "Activer le son"}>
            <Icon name={soundOn ? "bell" : "bellOff"} />
          </button>
        </div>
      </header>

      {!soundOn && (
        <p className={s.notice}>
          Le son est coupé : les nouvelles commandes n&apos;alertent pas.
          <button type="button" onClick={value.toggleSound}>
            Réactiver
          </button>
        </p>
      )}

      <main className={s.main}>{children}</main>

      {!unlocked && (
        <button type="button" className={s.overlay} onClick={unlock}>
          <span className={s.sheet}>
            <span className={s.sheetIcon}>
              <Icon name="bell" size={34} />
            </span>
            <strong>Activer le son des commandes</strong>
            <small>Le navigateur le demande à chaque ouverture. L&apos;écran restera allumé.</small>
            <span className={`${s.primary} ${s.wide}`}>Activer</span>
          </span>
        </button>
      )}

      {flash && (
        <button
          type="button"
          className={s.toast}
          onClick={() => {
            setFlash(null);
            if (pathname !== "/cuisine") router.push("/cuisine");
          }}
        >
          <span className={s.toastIcon}>
            <Icon name="orders" size={24} />
          </span>
          <span role="alert">
            <strong>Nouvelle commande {ticketNumber(flash.number)}</strong>
            <small>
              {flash.customer.name} · {eur(flash.total)}
            </small>
          </span>
        </button>
      )}
    </Ctx.Provider>
  );
}
