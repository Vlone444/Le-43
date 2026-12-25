"use client";

import Link from "next/link";
import { useActionState } from "react";
import { TEST_PRODUCT } from "@/content/menu";
import { simulateOrder } from "@/app/cuisine/diagnostic/actions";
import s from "./dashboard.module.css";

/** Crée une fausse commande déjà payée : alarme, notifications et mails partent comme pour une vraie, sans argent. */
export function SimulateOrder({ mail }: { mail: boolean }) {
  const [result, action, pending] = useActionState(simulateOrder, null);
  return (
    <form action={action}>
      {mail && (
        <div className={`${s.cell} ${s.stack}`}>
          <label className={s.cellText} htmlFor="sim-email">
            <strong>Ton e-mail</strong>
            <small>Facultatif : pour recevoir les mails du client.</small>
          </label>
          <input id="sim-email" name="email" type="email" autoComplete="email" placeholder="nom@exemple.fr" className={s.field} />
        </div>
      )}
      <button type="submit" className={s.cellBtn} disabled={pending}>
        {pending ? "Envoi…" : "Simuler une commande (gratuit)"}
      </button>
      <p role="status" className={result ? `${s.result} ${result.ok ? s.okText : s.red}` : "sr-only"}>
        {result?.message} {result?.ok && <Link href="/cuisine">Voir la commande</Link>}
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
      Tester un vrai paiement (1 €)
    </button>
  );
}
