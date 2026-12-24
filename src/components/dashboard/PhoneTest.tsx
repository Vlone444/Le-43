"use client";

import { useActionState } from "react";
import { TEST_PRODUCT } from "@/content/menu";
import { sendTestAlert } from "@/app/cuisine/diagnostic/actions";
import s from "./dashboard.module.css";

/** Bouton d'essai de l'alerte ntfy (commande d'exemple, rien n'est enregistré). */
export function PhoneTest() {
  const [result, action, pending] = useActionState(sendTestAlert, null);
  return (
    <form action={action}>
      <button type="submit" className={s.cellBtn} disabled={pending}>
        {pending ? "Envoi…" : "Envoyer une alerte d'essai"}
      </button>
      <p role="status" className={result ? `${s.result} ${result.ok ? s.okText : s.red}` : "sr-only"}>
        {result?.message}
      </p>
    </form>
  );
}

/** Met l'article d'essai dans le panier de cet appareil (à la place de son contenu) et ouvre le vrai parcours de paiement. */
export function PaymentTest() {
  return (
    <button
      type="button"
      className={s.cellBtn}
      onClick={() => {
        localStorage.setItem("le43-cart-v1", JSON.stringify([{ key: crypto.randomUUID(), productId: TEST_PRODUCT.id, selections: {}, quantity: 1 }]));
        window.location.href = "/commander/paiement";
      }}
    >
      Passer une commande test (1 €)
    </button>
  );
}
