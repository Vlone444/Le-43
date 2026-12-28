"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { OrderAlarm } from "@/lib/alarm";
import { isIOS } from "@/lib/device";
import { formatTime, serviceDay } from "@/lib/hours";
import { isPaused, OPEN_SHOP, resumeLabel, type ShopState } from "@/lib/shop/state";
import { site } from "@/content/site";
import { eur } from "@/lib/money";
import { refundDue, ticketNumber, type Order, type OrderStatus } from "@/lib/orders/types";
import { printTicket } from "@/lib/ticket";
import { Icon } from "./icons";
import { PushPrompt } from "./PushPrompt";
import { usePush } from "./usePush";
import s from "./dashboard.module.css";

const POLL_MS = 4000;

/** Actions acceptées par /api/kitchen/shop */
export type ShopAction =
  | { action: "pause"; for: "30" | "60" | "tomorrow" }
  | { action: "resume" }
  | { action: "close" | "reopen"; day: string }
  | { action: "stock"; keys: string[]; out: boolean };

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
  /** Pause, fermetures et ruptures : les mêmes sur tous les appareils */
  shop: ShopState;
  /** Change un réglage du restaurant ; renvoie un message d'erreur, ou null si c'est enregistré */
  setShop: (a: ShopAction) => Promise<string | null>;
  /** Relit les commandes tout de suite */
  reload: () => Promise<void>;
  push: ReturnType<typeof usePush>;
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
  { href: "/cuisine/stock", label: "Stock", icon: "stock" },
  { href: "/cuisine/historique", label: "Historique", icon: "history" },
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
  const push = usePush();
  const [orders, setOrders] = useState<Order[]>([]);
  const [shop, setShopState] = useState<ShopState>(OPEN_SHOP);
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState<"live" | "mock" | null>(null);
  const [online, setOnline] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [soundOn, setSoundOn] = useState(true);
  const [autoPrint, setAutoPrint] = useState(false);
  const [audible, setAudible] = useState(true); // évite un clignotement : vérifié au montage
  /** Fenêtre « Activer le son » à l'ouverture : un appui la ferme toujours, que le son démarre ou non */
  const [askSound, setAskSound] = useState(false);
  const [flash, setFlash] = useState<Order | null>(null);
  const alarm = useRef<OrderAlarm | null>(null);
  const known = useRef<Set<string> | null>(null);
  const autoPrintRef = useRef(autoPrint);
  // Un réglage en cours d'envoi : une lecture partie avant lui ne doit pas remettre l'ancien état à l'écran
  const shopEdits = useRef(0);

  useEffect(() => {
    autoPrintRef.current = autoPrint;
  }, [autoPrint]);

  useEffect(() => {
    const a = new OrderAlarm(setAudible);
    alarm.current = a;
    let wanted = true;
    try {
      setAutoPrint(localStorage.getItem("le43-autoprint") === "1");
      wanted = localStorage.getItem("le43-sound") !== "0";
      setSoundOn(wanted);
    } catch {}
    // Les navigateurs exigent un geste avant de jouer un son : la saisie du code en est un ;
    // sinon (page rouverte, session gardée) n'importe quel appui sur l'écran suffit.
    if (navigator.userActivation?.hasBeenActive) a.unlock().then((ok) => alarm.current === a && !ok && wanted && setAskSound(true));
    else {
      setAudible(false);
      setAskSound(wanted);
    }
    const onTouch = () => {
      if (!a.audible) a.unlock();
    };
    const onVisible = () => document.visibilityState === "visible" && a.wake();
    window.addEventListener("click", onTouch);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("click", onTouch);
      document.removeEventListener("visibilitychange", onVisible);
      alarm.current = null;
      a.dispose();
    };
  }, []);

  // Écran toujours allumé (tablette en cuisine) ; redemandé après l'appui, certains navigateurs l'exigent
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    const req = async () => {
      try {
        const l = await navigator.wakeLock.request("screen");
        if (done) l.release().catch(() => {});
        else lock = l;
      } catch {}
    };
    req();
    const onVis = () => document.visibilityState === "visible" && req();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      done = true;
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => {});
    };
  }, [askSound]);

  const poll = useCallback(async () => {
    const edits = shopEdits.current;
    try {
      const res = await fetch("/api/kitchen/orders", { cache: "no-store" });
      if (res.status === 401) return router.refresh(); // session expirée → code d'accès
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { orders: Order[]; shop: ShopState; mode: "live" | "mock" };
      setOnline(true);
      setLoaded(true);
      setMode(data.mode);
      setOrders(data.orders);
      if (edits === shopEdits.current) setShopState(data.shop);
      const ids = new Set(data.orders.map((o) => o.id));
      if (known.current) {
        const fresh = data.orders.filter((o) => o.status === "paid" && !known.current!.has(o.id));
        if (fresh.length) {
          setFlash(fresh[fresh.length - 1]);
          if (autoPrintRef.current && !isIOS()) fresh.forEach((o, i) => window.setTimeout(() => printTicket(o), i * 1500));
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
    if (fresh && soundOn && audible) a.start();
    else a.stop();
  }, [fresh, soundOn, audible]);

  useEffect(() => {
    document.title = fresh ? `(${fresh}) Nouvelle commande — Le 43` : "Dashboard — Le 43";
  }, [fresh, pathname]);

  // Pastille sur l'icône de l'appli : posée par la notification, tenue à jour tant que le dashboard est ouvert
  useEffect(() => {
    if (!loaded) return;
    (fresh ? navigator.setAppBadge?.(fresh) : navigator.clearAppBadge?.())?.catch(() => {});
  }, [fresh, loaded]);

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

  const setShop = useCallback(
    async (a: ShopAction) => {
      shopEdits.current++;
      // Interrupteur : il bouge tout de suite, puis l'état enregistré fait foi
      if (a.action === "stock") setShopState((p) => ({ ...p, out: a.out ? [...new Set([...p.out, ...a.keys])] : p.out.filter((k) => !a.keys.includes(k)) }));
      let error: string | null = null;
      try {
        const res = await fetch("/api/kitchen/shop", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(a) });
        if (res.status === 401) router.refresh();
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) error = data.error || "Réglage non enregistré. Réessaie.";
      } catch {
        error = "Pas de connexion : le réglage n'a pas été enregistré.";
      }
      shopEdits.current++;
      await poll();
      return error;
    },
    [poll, router],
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
      testAlarm: () => alarm.current?.unlock().then(() => alarm.current?.ring()),
      setStatus,
      shop,
      setShop,
      reload: poll,
      push,
      logout: async () => {
        await push.disable(); // un appareil déconnecté ne reçoit plus d'alertes
        await fetch("/api/kitchen/logout", { method: "POST" }).catch(() => {});
        router.refresh();
      },
    };
  }, [orders, loaded, online, now, soundOn, autoPrint, setStatus, shop, setShop, poll, push, router]);

  const paused = isPaused(shop, new Date(now));
  const due = orders.filter(refundDue);

  return (
    <Ctx.Provider value={value}>
      <div className={s.shell}>
        <header className={s.rail}>
          <Link href="/" className={s.home} aria-label="Retour au site du 43">
            <img src={site.media.logo} alt="" width={360} height={311} />
          </Link>
          <nav className={s.tabs} aria-label="Dashboard">
            {TABS.map((t) => (
              <Link key={t.href} href={t.href} className={s.tab} aria-current={pathname === t.href ? "page" : undefined}>
                <Icon name={t.icon} size={22} />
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
            <span role="status" className={online ? "sr-only" : s.netOff}>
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

        <div className={s.stage}>
          <div className={s.notices}>
            {!soundOn && (
              <p className={s.notice}>
                Le son est coupé : les nouvelles commandes n&apos;alertent pas.
                <button type="button" onClick={value.toggleSound}>
                  Réactiver
                </button>
              </p>
            )}
            {soundOn && !audible && !askSound && (
              <p className={s.notice}>
                Le son ne démarre pas : les nouvelles commandes ne sonneront pas ici.
                <button type="button" onClick={() => alarm.current?.unlock().then((ok) => ok && alarm.current?.ring())}>
                  Réessayer
                </button>
              </p>
            )}
            {paused && pathname !== "/cuisine/diagnostic" && (
              <p className={`${s.notice} ${s.noticeWarn}`}>
                Commandes en pause, reprise {resumeLabel(shop.pausedUntil!, new Date(now))}.
                <button type="button" onClick={() => setShop({ action: "resume" }).then((e) => e && alert(e))}>
                  Reprendre
                </button>
              </p>
            )}
            {due.length > 0 && pathname !== "/cuisine/historique" && (
              <p className={s.notice}>
                {due.length === 1 ? `La commande ${ticketNumber(due[0].number)} est annulée mais pas remboursée (${eur(due[0].total)}).` : `${due.length} commandes annulées ne sont pas remboursées.`}
                <Link href={`/cuisine/historique?jour=${serviceDay(new Date(due[0].paidAt!))}`}>Voir</Link>
              </p>
            )}
          </div>

          <PushPrompt push={push} />

          <main className={s.main}>{children}</main>
        </div>
      </div>

      {/* L'appui remonte jusqu'à `window`, où il démarre le son */}
      {askSound && (
        <button type="button" className={s.overlay} onClick={() => setAskSound(false)}>
          <span className={s.sheet}>
            <span className={s.sheetIcon}>
              <Icon name="bell" size={32} />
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
