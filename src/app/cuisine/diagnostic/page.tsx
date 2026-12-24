import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { isKitchenAuthed, kitchenConfigured } from "@/lib/kitchen-auth";
import { getStore, storeKind } from "@/lib/orders/store";
import { getPos } from "@/lib/pos";
import { notifyConfigured, notifyTest } from "@/lib/notify";
import { parisDateKey } from "@/lib/hours";
import { pingSumUp, resolveMerchantCode, sumupMode } from "@/lib/sumup";
import s from "./diagnostic.module.css";

export const metadata: Metadata = {
  title: "Diagnostic — Le 43",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

type Check = { label: string; ok: boolean | "warn"; detail?: string };

/**
 * Vérifie la mise en service : à ouvrir sur /cuisine/diagnostic (connecté à la cuisine) après avoir saisi les clés.
 * N'affiche jamais une clé, seulement si elle est présente et si SumUp l'accepte.
 */
export default async function DiagnosticPage({ searchParams }: { searchParams: Promise<{ essai?: string }> }) {
  const { essai } = await searchParams;

  async function sendTest() {
    "use server";
    if (!(await isKitchenAuthed())) return;
    const h = await headers();
    const base = (process.env.PUBLIC_BASE_URL || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? ""}`).replace(/\/$/, "");
    const r = await notifyTest(`${base}/cuisine`);
    redirect(`/cuisine/diagnostic?essai=${r.ok ? "ok" : "ko"}`);
  }

  if (!(await isKitchenAuthed())) {
    return (
      <main className={s.page}>
        <h1>Diagnostic</h1>
        <p>Connecte-toi d&apos;abord à l&apos;écran cuisine avec le code d&apos;accès.</p>
        <Link href="/cuisine" className={s.btn}>
          Aller à l&apos;écran cuisine
        </Link>
      </main>
    );
  }

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "localhost"}`;
  const base = (process.env.PUBLIC_BASE_URL || origin).replace(/\/$/, "");
  const apiKey = process.env.SUMUP_API_KEY ?? "";
  const resolved = apiKey ? await resolveMerchantCode() : null;
  const merchant = resolved?.code ?? process.env.SUMUP_MERCHANT_CODE ?? "";
  const live = sumupMode() === "live";
  const ping = apiKey ? await pingSumUp() : null;
  const pos = getPos();

  let paidToday = 0;
  let posFailed = 0;
  try {
    const today = parisDateKey(new Date());
    const all = await getStore().list();
    paidToday = all.filter((o) => o.paidAt && parisDateKey(new Date(o.paidAt)) === today && o.payment.provider === "sumup").length;
    posFailed = all.filter((o) => o.pos?.status === "failed").length;
  } catch {}

  const checks: Check[] = [
    { label: "Clé API SumUp (SUMUP_API_KEY)", ok: Boolean(apiKey), detail: apiKey ? (apiKey.startsWith("sup_sk_") ? "Présente." : "Présente (format inhabituel : une clé secrète commence en général par sup_sk_).") : "Absente : le site est en mode simulation." },
    {
      label: "Code marchand",
      ok: merchant ? (/^[A-Z0-9]{6,12}$/.test(merchant) ? true : "warn") : false,
      detail: merchant
        ? `${/^[A-Z0-9]{6,12}$/.test(merchant) ? "Trouvé" : "Trouvé mais le format est inhabituel (ex. MH4H92C7)"} ${resolved?.source === "api" ? "automatiquement auprès de SumUp avec la clé API (SUMUP_MERCHANT_CODE n'est pas nécessaire)." : "dans SUMUP_MERCHANT_CODE."}`
        : resolved?.error ?? "Absent : ajouter la clé API (le code est alors lu automatiquement) ou SUMUP_MERCHANT_CODE.",
    },
    { label: "Connexion à SumUp", ok: ping ? ping.ok : false, detail: ping ? ping.message : "Non testée (pas de clé)." },
    { label: "Mode du site", ok: live ? true : "warn", detail: live ? "RÉEL : les paiements sont encaissés." : "SIMULATION : faux paiement, aucun argent encaissé." },
    { label: "Écran cuisine (KITCHEN_PIN + KITCHEN_SESSION_SECRET)", ok: kitchenConfigured(), detail: kitchenConfigured() ? "Code d'accès et secret de session définis." : "Manquants : tant que SumUp est actif, les commandes sont refusées." },
    { label: "Alerte sur téléphone (NTFY_TOPIC)", ok: notifyConfigured() ? true : "warn", detail: notifyConfigured() ? "Activée : chaque commande payée envoie une alerte aux téléphones abonnés. Utilise le bouton d'essai ci-dessous." : "Non configurée : aucune alerte sur téléphone (l'écran cuisine sonne quand même)." },
    { label: "Adresse publique", ok: base.startsWith("https://") ? true : "warn", detail: `${base}${process.env.PUBLIC_BASE_URL ? "" : " (déduite de la page ; PUBLIC_BASE_URL n'est pas défini)"}. SumUp préviendra le site sur ${base}/api/sumup/webhook.` },
    { label: "Stockage des commandes", ok: storeKind() === "d1", detail: storeKind() === "d1" ? "Base Cloudflare D1." : "Fichier local (ne convient pas à la mise en ligne sur Cloudflare)." },
    { label: "Envoi vers une caisse / imprimante (POS_PROVIDER)", ok: pos ? (pos.isConfigured() ? true : "warn") : true, detail: pos ? `${pos.id} — ${pos.isConfigured() ? "configuré" : "clés manquantes"}.` : "Aucun branchement : l'écran cuisine suffit." },
  ];
  const blocking = checks.some((c) => c.ok === false);

  return (
    <main className={s.page}>
      <h1>Diagnostic de mise en service</h1>
      <p className={blocking ? s.bad : s.good}>
        {blocking ? "Pas prêt à encaisser : corrige les points en rouge." : live ? "Prêt : le site encaisse de vrais paiements." : "Simulation : tout marche, sans argent réel."}
      </p>
      <ul className={s.list}>
        {checks.map((c) => (
          <li key={c.label} className={c.ok === true ? s.ok : c.ok === "warn" ? s.warn : s.ko}>
            <span aria-hidden="true">{c.ok === true ? "✓" : c.ok === "warn" ? "!" : "✕"}</span>
            <div>
              <strong>{c.label}</strong>
              {c.detail && <small>{c.detail}</small>}
            </div>
          </li>
        ))}
      </ul>
      <p className={s.meta}>
        Paiements SumUp encaissés aujourd&apos;hui : {paidToday}
        {posFailed > 0 && ` · ${posFailed} commande(s) non transmise(s) à la caisse`}
      </p>
      {notifyConfigured() && (
        <form action={sendTest}>
          <button type="submit" className={s.btn}>
            Envoyer une alerte d&apos;essai sur les téléphones
          </button>
          {essai === "ok" && <p className={s.good}>Alerte envoyée : elle doit arriver dans quelques secondes.</p>}
          {essai === "ko" && <p className={s.bad}>L&apos;envoi a échoué : vérifier NTFY_TOPIC (et NTFY_SERVER si tu en utilises un).</p>}
        </form>
      )}
      <Link href="/cuisine" className={s.btn}>
        Retour à l&apos;écran cuisine
      </Link>
    </main>
  );
}
