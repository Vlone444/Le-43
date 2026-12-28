import { headers } from "next/headers";
import { PauseControl } from "@/components/dashboard/PauseControl";
import { PaymentTest, SimulateOrder } from "@/components/dashboard/Tests";
import s from "@/components/dashboard/dashboard.module.css";
import { serviceDay } from "@/lib/hours";
import { isKitchenAuthed, kitchenConfigured } from "@/lib/kitchen-auth";
import { mailConfigured, pingMail } from "@/lib/mail";
import { getStore, storeKind } from "@/lib/orders/store";
import { getPos } from "@/lib/pos";
import { listDevices, missedLast } from "@/lib/push/store";
import { pingSumUp, resolveMerchantCode, sumupMode } from "@/lib/sumup";

type Check = { label: string; ok: boolean | "warn"; value: string; detail?: string };

/** Vérifie la mise en service. N'affiche jamais une clé, seulement si elle est présente et si SumUp l'accepte. */
export default async function DiagnosticPage() {
  if (!(await isKitchenAuthed())) return null; // le layout affiche alors le code d'accès

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "localhost"}`;
  const base = (process.env.PUBLIC_BASE_URL || origin).replace(/\/$/, "");
  const apiKey = process.env.SUMUP_API_KEY ?? "";
  const live = sumupMode() === "live";
  const pos = getPos();
  const [resolved, ping, all, devices, mail] = await Promise.all([
    apiKey ? resolveMerchantCode() : null,
    apiKey ? pingSumUp() : null,
    getStore()
      .list()
      .catch(() => null),
    listDevices().catch(() => []),
    mailConfigured() ? pingMail() : null,
  ]);
  const merchant = resolved?.code ?? process.env.SUMUP_MERCHANT_CODE ?? "";
  const merchantOk = /^[A-Z0-9]{6,12}$/.test(merchant);
  const today = serviceDay(new Date());
  const paidToday = all?.filter((o) => o.paidAt && serviceDay(new Date(o.paidAt)) === today && o.payment.provider === "sumup").length;
  const posFailed = all?.filter((o) => o.pos?.status === "failed").length ?? 0;
  const d1 = storeKind() === "d1";
  const alerted = devices.filter((d) => d.sentAt && d.seenAt);
  const missed = alerted.filter((d) => missedLast(d)).length;

  const groups: { title: string; checks: Check[] }[] = [
    {
      title: "Paiement",
      checks: [
        { label: "Mode", ok: live ? true : "warn", value: live ? "Réel" : "Simulation", detail: live ? "Les paiements sont encaissés." : "Faux paiement, aucun argent encaissé." },
        { label: "Connexion à SumUp", ok: ping?.ok ?? false, value: ping?.ok ? "Active" : ping ? "En échec" : "Non testée", detail: ping?.ok ? undefined : (ping?.message ?? "Aucune clé à tester.") },
        {
          label: "Clé API",
          ok: apiKey ? (apiKey.startsWith("sup_sk_") ? true : "warn") : false,
          value: apiKey ? "Présente" : "Absente",
          detail: !apiKey ? "Ajouter SUMUP_API_KEY dans Cloudflare." : apiKey.startsWith("sup_sk_") ? undefined : "Format inhabituel : une clé secrète commence en général par sup_sk_.",
        },
        {
          label: "Code marchand",
          ok: merchant ? (merchantOk ? true : "warn") : false,
          value: merchant ? "Trouvé" : "Introuvable",
          detail: merchant ? (merchantOk ? undefined : "Format inhabituel (ex. MH4H92C7).") : (resolved?.error ?? "Il est lu automatiquement une fois la clé API ajoutée."),
        },
      ],
    },
    {
      title: "Alertes",
      checks: [
        { label: "Accès au dashboard", ok: kitchenConfigured(), value: kitchenConfigured() ? "Protégé" : "Non configuré", detail: kitchenConfigured() ? undefined : "KITCHEN_PIN ou KITCHEN_SESSION_SECRET manque : les commandes réelles sont refusées." },
        {
          label: "Notifications de l'équipe",
          ok: devices.length && (!missed || missed < alerted.length) ? true : "warn",
          value: devices.length ? `${devices.length} appareil${devices.length > 1 ? "s" : ""}` : "Aucun appareil",
          detail: !devices.length
            ? "À activer dans Réglages, sur chaque téléphone à prévenir."
            : missed
              ? `${missed === alerted.length ? "Aucun appareil n'a" : `${missed} sur ${alerted.length} n'${missed > 1 ? "ont" : "a"} pas`} confirmé la dernière alerte. À vérifier dans Réglages › Tester la notification.`
              : undefined,
        },
        {
          label: "Mails aux clients",
          ok: mail?.ok ? true : "warn",
          value: mail ? (mail.ok ? "Actifs" : "En échec") : "Inactifs",
          detail: mail ? (mail.ok ? undefined : mail.message) : "Ajouter BREVO_API_KEY et MAIL_FROM dans Cloudflare.",
        },
        {
          label: "Caisse ou imprimante réseau",
          ok: pos ? (pos.isConfigured() && !posFailed ? true : "warn") : true,
          value: pos ? (pos.isConfigured() ? "Branchée" : "Clés manquantes") : "Aucune",
          detail: posFailed ? `${posFailed} commande(s) non transmise(s).` : undefined,
        },
      ],
    },
    {
      title: "Système",
      checks: [
        { label: "Stockage des commandes", ok: all ? d1 : false, value: all ? (d1 ? "Cloudflare D1" : "Fichier local") : "Illisible", detail: all ? (d1 ? undefined : "Ne convient pas à un site en ligne sur Cloudflare.") : "La base des commandes ne répond pas." },
        { label: "Adresse publique", ok: base.startsWith("https://") ? true : "warn", value: base.replace(/^https?:\/\//, "") },
      ],
    },
  ];
  const flat = groups.flatMap((g) => g.checks);
  const blocking = flat.filter((c) => c.ok === false).length;

  return (
    <div className={s.narrow}>
      <h1 className={s.title}>Diagnostic</h1>

      <section className={s.hero}>
        <Mark ok={blocking ? false : live ? true : "warn"} big />
        <div>
          <strong>{blocking ? "Pas prêt à encaisser" : live ? "Tout fonctionne" : "Mode simulation"}</strong>
          <small>{blocking ? `${blocking} point${blocking > 1 ? "s" : ""} à corriger ci-dessous.` : live ? "Le site encaisse de vrais paiements." : "Tout marche, sans argent réel."}</small>
        </div>
        <p>
          <b>{paidToday ?? "—"}</b>
          <small>{paidToday === 1 ? "commande payée" : "commandes payées"} aujourd&apos;hui</small>
        </p>
      </section>

      {groups.map((g) => (
        <section key={g.title}>
          <h2 className={s.groupTitle}>{g.title}</h2>
          <ul className={s.group}>
            {g.checks.map((c) => (
              <li key={c.label} className={s.cell}>
                <Mark ok={c.ok} />
                <div className={s.cellText}>
                  <strong>{c.label}</strong>
                  {c.detail && <small>{c.detail}</small>}
                </div>
                <span className={s.value}>{c.value}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <h2 className={s.groupTitle}>Essais</h2>
      <ul className={s.group}>
        <li>
          <SimulateOrder mail={mailConfigured()} />
        </li>
      </ul>
      <p className={s.foot}>Fausse commande déjà payée, marquée « ESSAI » : alarme, notifications, mails et suivi se déclenchent comme pour une vraie.</p>
      <ul className={s.group}>
        <li>
          <PaymentTest />
        </li>
      </ul>
      <p className={s.foot}>
        {live ? "Vrai paiement de 1 € (le minimum de SumUp), à rembourser ensuite depuis Historique." : "Paiement simulé, sans argent réel."} Remplace le panier de cet appareil.
      </p>

      <PauseControl />
    </div>
  );
}

function Mark({ ok, big }: { ok: Check["ok"]; big?: boolean }) {
  const [cls, label, d] = ok === true ? [s.green, "OK", "M7 12.5l3.2 3.2L17 9"] : ok === "warn" ? [s.orange, "À vérifier", "M12 7v6M12 16.5v.1"] : [s.red_, "À corriger", "M8.5 8.5l7 7M15.5 8.5l-7 7"];
  return (
    <span className={`${s.mark} ${cls} ${big ? s.markBig : ""}`} role="img" aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={d} />
      </svg>
    </span>
  );
}
