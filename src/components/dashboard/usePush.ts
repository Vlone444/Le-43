"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

/** « install » : iPhone / iPad, où les notifications n'existent que depuis l'icône de l'écran d'accueil. */
export type PushState = "checking" | "unsupported" | "install" | "blocked" | "off" | "on";

const API = "/api/kitchen/push";
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const registration = () => navigator.serviceWorker.getRegistration("/cuisine");

const send = async (method: "POST" | "DELETE", body: unknown, query = "") => {
  const res = await fetch(API + query, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Le serveur n'a pas répondu.");
};

async function subscribe(hello = false) {
  const reg = await navigator.serviceWorker.register("/push-sw.js", { scope: "/cuisine" });
  const { key } = (await (await fetch(API, { cache: "no-store" })).json()) as { key?: string };
  if (!key) throw new Error("Le serveur n'est pas configuré.");
  // subscribe() exige un service worker actif
  const worker = reg.installing ?? reg.waiting;
  if (!reg.active && worker) await new Promise<void>((ok) => worker.addEventListener("statechange", () => worker.state === "activated" && ok()));
  let sub = await reg.pushManager.getSubscription();
  // Clé du serveur changée depuis l'activation : l'ancien abonnement ne marche plus
  const used = sub?.options.applicationServerKey;
  if (sub && used && btoa(String.fromCharCode(...new Uint8Array(used))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "") !== key) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await send("POST", sub.toJSON(), hello ? "?hello=1" : "");
}

export function usePush() {
  const [state, setState] = useState<PushState>("checking");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!supported()) {
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        return setState(ios ? "install" : "unsupported");
      }
      if (Notification.permission === "denied") return setState("blocked");
      const sub = await (await registration())?.pushManager.getSubscription();
      if (!sub || Notification.permission !== "granted") return setState("off");
      setState("on");
      await subscribe(); // réenregistre l'appareil au cas où le serveur l'aurait oublié
    })().catch(() => setState((v) => (v === "checking" ? "off" : v)));
  }, []);

  const enable = useCallback(async () => {
    setError(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "blocked" : "off");
      await subscribe(true);
      setState("on");
    } catch (e) {
      setState("off");
      setError(`Activation impossible : ${(e as Error).message}`);
    }
  }, []);

  const disable = useCallback(async () => {
    setError(null);
    if (!supported()) return;
    const sub = await (await registration())?.pushManager.getSubscription();
    if (!sub) return;
    await send("DELETE", { endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
    setState("off");
  }, []);

  return useMemo(() => ({ state, error, enable, disable }), [state, error, enable, disable]);
}
