"use client";

import { useActionState } from "react";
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
