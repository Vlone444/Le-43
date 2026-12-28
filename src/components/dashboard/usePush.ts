"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { isIOS } from "@/lib/device";

/** « install » : iPhone / iPad, où les notifications n'existent que depuis l'icône de l'écran d'accueil. */
export type PushState = "checking" | "unsupported" | "install" | "blocked" | "off" | "on";
/** Essai : en cours, confirmé, parti sans confirmation (normal sur iPhone), ou perdu (le lien vient d'être recréé). */
export type PushTest = "sending" | "received" | "sent" | "lost" | null;

type Saved = { seenAt: string | null; missed: boolean; now: string };

const API = "/api/kitchen/push";
const RENEWED_KEY = "le43-push-renewed";
const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const registration = () => navigator.serviceWorker.getRegistration("/cuisine");
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const send = async (method: "POST" | "DELETE", body: unknown, query = "") => {
  const res = await fetch(API + query, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || "Le serveur n'a pas répondu.");
  return data as Saved;
};

/** Abonne cet appareil (ou le réenregistre). `renew` : jette le lien actuel et en crée un neuf. */
async function subscribe({ query = "", renew = false } = {}) {
  const reg = await navigator.serviceWorker.register("/push-sw.js", { scope: "/cuisine" });
  const { key } = (await (await fetch(API, { cache: "no-store" })).json()) as { key?: string };
  if (!key) throw new Error("Le serveur n'est pas configuré.");
  // subscribe() exige un service worker actif
  const worker = reg.installing ?? reg.waiting;
  if (!reg.active && worker) await new Promise<void>((ok) => worker.addEventListener("statechange", () => worker.state === "activated" && ok()));
  let sub = await reg.pushManager.getSubscription();
  const replaces = sub?.endpoint;
  // Clé du serveur changée depuis l'activation : l'ancien abonnement ne marche plus
  const used = sub?.options.applicationServerKey;
  const oldKey = !!used && btoa(String.fromCharCode(...new Uint8Array(used))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "") !== key;
  if (sub && (oldKey || renew)) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  return send("POST", { ...sub.toJSON(), ...(replaces && replaces !== sub.endpoint ? { replaces } : {}) }, query);
}

/** Recrée le lien avec cet appareil, au plus une fois par heure sans qu'on le demande. */
async function renewIfDue() {
  try {
    if (Date.now() - Number(localStorage.getItem(RENEWED_KEY) ?? 0) < 3_600_000) return;
    localStorage.setItem(RENEWED_KEY, String(Date.now()));
  } catch {
    return;
  }
  await subscribe({ renew: true });
}

export function usePush() {
  const [state, setState] = useState<PushState>("checking");
  const [error, setError] = useState<string | null>(null);
  const [test, setTest] = useState<PushTest>(null);

  useEffect(() => {
    (async () => {
      if (!supported()) return setState(isIOS() ? "install" : "unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const sub = await (await registration())?.pushManager.getSubscription();
      if (!sub || Notification.permission !== "granted") return setState("off");
      setState("on");
      // Réenregistre l'appareil au cas où le serveur l'aurait oublié ; la dernière alerte n'est jamais arrivée → nouveau lien
      const saved = await subscribe();
      if (saved.missed) await renewIfDue();
      if (!(await (await registration())?.pushManager.getSubscription())) setState("off");
    })().catch(() => setState((v) => (v === "checking" ? "off" : v)));
  }, []);

  const enable = useCallback(async () => {
    setError(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "blocked" : "off");
      await subscribe({ query: "?hello=1" });
      setState("on");
    } catch (e) {
      setState("off");
      setError(`Activation impossible : ${(e as Error).message}`);
    }
  }, []);

  const disable = useCallback(async () => {
    setError(null);
    setTest(null);
    if (!supported()) return;
    const sub = await (await registration())?.pushManager.getSubscription();
    if (!sub) return;
    await send("DELETE", { endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
    setState("off");
  }, []);

  /** Envoie une alerte dans quelques secondes puis attend que l'appareil la confirme (même verrouillé entre-temps). */
  const runTest = useCallback(async () => {
    setError(null);
    setTest("sending");
    try {
      const { now: since } = await subscribe({ query: "?test=1" });
      const started = Date.now();
      for (;;) {
        await wait(3_000);
        const saved = await subscribe().catch(() => null); // hors ligne un instant : on réessaie
        if (saved?.seenAt && saved.seenAt > since) return setTest("received");
        if (!saved || Date.now() - started < 30_000) continue;
        if (!saved.missed) return setTest("sent");
        await subscribe({ renew: true });
        return setTest("lost");
      }
    } catch (e) {
      setTest(null);
      setError(`Essai impossible : ${(e as Error).message}`);
    }
  }, []);

  return useMemo(() => ({ state, error, test, enable, disable, runTest }), [state, error, test, enable, disable, runTest]);
}
