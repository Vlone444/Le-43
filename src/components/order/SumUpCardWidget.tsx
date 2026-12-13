"use client";

import { useEffect, useRef, useState } from "react";

/** Types minimaux du widget de paiement SumUp (Card widget v2). */
type SumUpResponseType = "sent" | "invalid" | "auth-screen" | "error" | "success" | "fail";
type SumUpMount = { unmount: () => void; submit: () => void; update: (o: Record<string, unknown>) => void };
declare global {
  interface Window {
    SumUpCard?: {
      mount: (o: {
        id: string;
        checkoutId: string;
        locale?: string;
        showSubmitButton?: boolean;
        showFooter?: boolean;
        showEmail?: boolean;
        onResponse?: (type: SumUpResponseType, body: unknown) => void;
        onLoad?: () => void;
      }) => SumUpMount;
    };
  }
}

const SDK = "https://gateway.sumup.com/gateway/ecom/card/v2/sdk.js";
let sdkPromise: Promise<void> | null = null;

function loadSdk() {
  if (window.SumUpCard) return Promise.resolve();
  sdkPromise ??= new Promise<void>((resolve, reject) => {
    const el = document.createElement("script");
    el.src = SDK;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      sdkPromise = null;
      reject(new Error("Impossible de charger le module de paiement SumUp."));
    };
    document.head.appendChild(el);
  });
  return sdkPromise;
}

/**
 * Formulaire de carte bancaire SumUp, intégré à la page.
 * ⚠️ Un « success » renvoyé par le widget n'est pas une preuve de paiement :
 *    le parent doit faire vérifier la commande par le serveur.
 */
export function SumUpCardWidget({ checkoutId, onSuccess, onFailure }: { checkoutId: string; onSuccess: () => void; onFailure: (msg: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const cb = useRef({ onSuccess, onFailure });
  cb.current = { onSuccess, onFailure };

  useEffect(() => {
    let mounted: SumUpMount | null = null;
    let cancelled = false;
    loadSdk()
      .then(() => {
        if (cancelled || !window.SumUpCard) return;
        mounted = window.SumUpCard.mount({
          id: "sumup-card",
          checkoutId,
          locale: "fr-FR",
          showSubmitButton: true,
          showFooter: true,
          onLoad: () => setLoading(false),
          onResponse: (type) => {
            if (type === "success") cb.current.onSuccess();
            else if (type === "fail") cb.current.onFailure("Paiement refusé. Vérifiez votre carte ou essayez-en une autre.");
            else if (type === "error") cb.current.onFailure("Le paiement n'a pas pu aboutir. Réessayez.");
          },
        });
        window.setTimeout(() => setLoading(false), 4000);
      })
      .catch((e: Error) => setLoadError(e.message));
    return () => {
      cancelled = true;
      try {
        mounted?.unmount();
      } catch {}
    };
  }, [checkoutId]);

  return (
    <div>
      {loading && !loadError && <p style={{ color: "#555", padding: "12px 4px" }}>Chargement du paiement sécurisé…</p>}
      {loadError && (
        <p role="alert" style={{ color: "#c62828", padding: "12px 4px" }}>
          {loadError}
        </p>
      )}
      <div id="sumup-card" />
    </div>
  );
}
