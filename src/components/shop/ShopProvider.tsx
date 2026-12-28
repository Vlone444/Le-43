"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { isPaused, OPEN_SHOP, resumeLabel, type OutSet, type ShopState } from "@/lib/shop/state";

type Shop = {
  closedDays: string[];
  out: OutSet;
  /** Pause en cours : « vers 20h30 » ou « demain » ; null si les commandes sont ouvertes */
  pausedLabel: string | null;
  refresh: () => void;
};

const Ctx = createContext<Shop>({ closedDays: [], out: new Set(), pausedLabel: null, refresh: () => {} });
export const useShop = () => useContext(Ctx);

const REFRESH_MS = 60_000;

/** Pause, fermetures et ruptures réglées depuis le dashboard, relues chaque minute tant que la page est visible. */
export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [shop, setShop] = useState<ShopState>(OPEN_SHOP);
  const [pausedLabel, setPausedLabel] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/shop", { cache: "no-store" });
      if (!res.ok) return;
      const next = (await res.json()) as ShopState;
      setShop((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    } catch {} // hors ligne : on garde le dernier état connu, le serveur vérifie de toute façon à la commande
  }, []);

  useEffect(() => {
    const tick = () => document.visibilityState === "visible" && refresh();
    tick();
    const t = window.setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  // La pause se termine toute seule, sans attendre la prochaine lecture
  useEffect(() => {
    const update = () => setPausedLabel(isPaused(shop) ? resumeLabel(shop.pausedUntil!) : null);
    update();
    if (!shop.pausedUntil) return;
    const t = window.setInterval(update, 5_000);
    return () => window.clearInterval(t);
  }, [shop]);

  const value = useMemo(() => ({ closedDays: shop.closedDays, out: new Set(shop.out), pausedLabel, refresh }), [shop, pausedLabel, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
