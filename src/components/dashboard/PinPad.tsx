"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { site } from "@/content/site";
import { Icon } from "./icons";
import s from "./dashboard.module.css";

/** Code d'accès du tableau de bord (KITCHEN_PIN). */
export function PinPad() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = useCallback(
    async (value: string) => {
      if (busy || value.length < 4) return;
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/kitchen/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: value }) });
        if (res.ok) return router.refresh(); // le serveur renvoie alors le tableau de bord
        setError((await res.json().catch(() => ({}))).error || "Code incorrect.");
      } catch {
        setError("Pas de connexion. Réessaie.");
      }
      setBusy(false);
      setPin("");
    },
    [busy, router],
  );

  const press = (d: string) => !busy && setPin((p) => (p + d).slice(0, 8));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (busy) return;
      if (/^\d$/.test(e.key)) setPin((p) => (p + e.key).slice(0, 8));
      else if (e.key === "Backspace") setPin((p) => p.slice(0, -1));
      else if (e.key === "Enter") {
        e.preventDefault(); // sinon le bouton qui a le focus est aussi activé
        send(pin);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pin, send, busy]);

  return (
    <main className={s.login}>
      <div className={s.loginBox}>
        <img src={site.media.logo} alt="Le 43" width={360} height={311} />
        <h1>Code d&apos;accès</h1>
        <div className={s.dots} role="img" aria-label={`${pin.length} chiffres saisis`}>
          {Array.from({ length: Math.max(4, pin.length) }, (_, i) => (
            <span key={i} className={i < pin.length ? s.dotOn : ""} />
          ))}
        </div>
        <p className={s.loginError} role="alert">
          {error}
        </p>
        <div className={s.keys}>
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => press(d)}>
              {d}
            </button>
          ))}
          <span />
          <button type="button" onClick={() => press("0")}>
            0
          </button>
          <button type="button" className={s.keyPlain} onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Effacer">
            <Icon name="delete" size={26} />
          </button>
        </div>
        <button type="button" className={`${s.primary} ${s.wide}`} disabled={busy || pin.length < 4} onClick={() => send(pin)}>
          {busy ? "Connexion…" : "Ouvrir"}
        </button>
        <Link href="/" className={s.textLink}>
          Retour au site
        </Link>
      </div>
    </main>
  );
}
