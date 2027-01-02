"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { PaymentLogos, SumUpLogo } from "@/components/cart/PaymentLogos";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { useShop } from "@/components/shop/ShopProvider";
import { isTestCart } from "@/content/menu";
import { fullAddress, site } from "@/content/site";
import { canOrderNow, earliestPickup, formatTime, pickupSlots } from "@/lib/hours";
import { eur } from "@/lib/money";
import { CartReview } from "./CartReview";
import { PENDING_ORDER_KEY } from "./OrderTracker";
import s from "./CheckoutFlow.module.css";

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const Lock = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2.5" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

/** Paiement simulé (sans clés SumUp). En réel, le client part directement sur la page de paiement SumUp. */
type MockPayment = { orderId: string; total: number };
/** Champ obligatoire */
const Req = () => (
  <span className={s.req} aria-hidden="true">
    *
  </span>
);
const PROFILE_KEY = "le43-profile";

export function CheckoutFlow() {
  const cart = useCart();
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  /** « asap », ou l'heure du créneau choisi */
  const [when, setWhen] = useState("asap");
  const [allergy, setAllergy] = useState<"non" | "oui" | null>(null);
  const [allergies, setAllergies] = useState("");
  const allergyField = useRef<HTMLFieldSetElement>(null);
  const [terms, setTerms] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<MockPayment | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  // Étape 1 : panier ; étape 2 : infos (#infos dans l'adresse, pour que « retour » ramène au panier) ; étape 3 : paiement
  const [step, setStep] = useState<"cart" | "infos">("cart");

  useEffect(() => {
    const sync = () => setStep(window.location.hash === "#infos" ? "infos" : "cart");
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const goInfos = () => {
    if (window.location.hash !== "#infos") window.history.pushState(null, "", "#infos");
    setStep("infos");
    window.scrollTo(0, 0);
  };
  const backToCart = () => {
    if (window.location.hash === "#infos") window.history.back();
    else setStep("cart");
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    try {
      const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
      if (p.name) setName(p.name);
      if (p.phone) setPhone(p.phone);
      if (p.email) setEmail(p.email);
    } catch {}
    return () => window.clearInterval(t);
  }, []);

  // Retour en arrière depuis SumUp : le navigateur ressort la page telle quelle, avec le bouton encore occupé
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const { closedDays, pausedLabel, refresh } = useShop();
  const test = isTestCart(cart.items);
  const paused = !!pausedLabel && !test;
  const slots = now ? pickupSlots(now, closedDays) : [];
  const openNow = test || (now ? canOrderNow(now, closedDays) : true);
  // Fermé, ou créneau passé entre-temps : le premier créneau disponible
  const pickup = when === "asap" && openNow ? "asap" : slots.some((x) => x.value === when) ? when : (slots[0]?.value ?? "");

  if (!cart.ready) return <div className={s.loading}>Chargement…</div>;

  if (!payment && cart.lines.length === 0) {
    return (
      <div className={s.empty}>
        <p className={s.emptyTitle}>Ton panier est vide.</p>
        <p>Ajoute quelques bonnes choses avant de commander.</p>
        <Link href="/commander" className={s.emptyBtn}>
          Voir la carte
        </Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const missing = allergy === null ? "Dis-nous s'il y a des allergènes à signaler." : allergy === "oui" && allergies.trim().length < 2 ? "Écris les allergènes à signaler." : null;
    if (missing) {
      allergyField.current?.scrollIntoView({ block: "center" });
      allergyField.current?.querySelector<HTMLElement>(allergy ? "textarea" : "input")?.focus({ preventScroll: true });
      return setError(missing);
    }
    if (!terms) return setError("Merci d'accepter les conditions de vente.");
    setBusy(true);
    try {
      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, phone, email }));
      } catch {}
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.items.map(({ productId, quantity, selections }) => ({ productId, quantity, selections })),
          customer: { name, phone, email: site.ordering.askEmail ? email : "" },
          pickup: pickup === "asap" ? { mode: "asap" } : { mode: "slot", at: pickup },
          note: note || undefined,
          allergies: allergy === "oui" ? allergies : "",
          acceptTerms: terms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur, réessaie.");
      try {
        // Retrouvé par la page de suivi : la validation 3-D Secure y ramène directement, sans repasser ici
        localStorage.setItem(PENDING_ORDER_KEY, data.orderId);
      } catch {}
      if (data.payment.url) {
        window.location.assign(data.payment.url); // le bouton reste occupé jusqu'au départ vers SumUp
        return;
      }
      setPayment({ orderId: data.orderId, total: data.total });
      window.scrollTo({ top: 0, behavior: "smooth" });
      setBusy(false);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
      refresh(); // une pause ou une rupture vient peut-être de changer
    }
  };

  const mockPay = async (outcome: "success" | "fail") => {
    if (!payment) return;
    setBusy(true);
    setPayError(null);
    const res = await fetch("/api/sumup/mock-pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: payment.orderId, outcome }),
    });
    const data = await res.json();
    setBusy(false);
    if (data.status === "paid") {
      cart.clear();
      router.replace(`/commande/${payment.orderId}`);
    } else setPayError(data.error || "Paiement refusé (simulation).");
  };

  const summary = (
    <aside className={`${s.summary} ${payment ? "" : s.desktopOnly}`} aria-label="Récapitulatif">
      <h2>
        Ta commande <span>({cart.count} article{cart.count > 1 ? "s" : ""})</span>
      </h2>
      <ul className={s.items}>
        {cart.lines.map((l) => (
          <li key={l.key}>
            <ProductVisual image={l.image} cutout={l.cutout} illustration={l.illustration} alt={l.name} className={s.thumb} sizes="56px" />
            <div>
              <strong>
                {l.quantity} × {l.name}
              </strong>
              {l.options.length > 0 && <span>{l.options.join(" · ")}</span>}
            </div>
            <em>{eur(l.total)}</em>
          </li>
        ))}
      </ul>
      <div className={s.total}>
        <span>
          <strong>Total</strong> TVA incluse
        </span>
        <strong>{eur(payment?.total ?? cart.total)}</strong>
      </div>
      <p className={s.where}>
        Retrait au comptoir : <strong>Le 43</strong>, {fullAddress}
      </p>
      <p className={s.secure}>
        <Lock />
        Paiement sécurisé par {site.payment.provider}
      </p>
      <PaymentLogos methods={site.payment.methods} className={s.logos} />
    </aside>
  );

  if (payment) {
    return (
      <div className={s.layout}>
        <section className={s.sheet} aria-labelledby="pay-title">
          <div className={s.head}>
            <p className={s.step}>Étape 3 / 3</p>
            <h1 id="pay-title" className={s.title}>
              Paiement
            </h1>
          </div>
          <div className={s.mock}>
            <span className={s.badge}>Mode simulation</span>
            <p>
              SumUp n&apos;est pas encore connecté (clés API absentes) : <strong>aucun paiement réel</strong>. Ce mode permet de tester tout le
              parcours, jusqu&apos;à l&apos;alarme en cuisine.
            </p>
            <div className={s.fakeCard} aria-hidden="true">
              <span>SumUp</span>
              <span>•••• •••• •••• 4242</span>
              <span>12/30</span>
            </div>
            <div className={s.mockBtns}>
              <button type="button" className={s.cta} disabled={busy} onClick={() => mockPay("success")}>
                Payer {eur(payment.total)} (test)
                <Arrow />
              </button>
              <button type="button" className={s.ghost} disabled={busy} onClick={() => mockPay("fail")}>
                Simuler un refus
              </button>
            </div>
          </div>
          {busy && <p className={s.info}>Vérification du paiement…</p>}
          {payError && (
            <p className={s.error} role="alert">
              {payError}
            </p>
          )}
          <p className={s.secureNote}>
            <Lock />
            Paiement sécurisé par {site.payment.provider}. Tes données bancaires ne transitent jamais par nos serveurs.
          </p>
        </section>
        {summary}
      </div>
    );
  }

  if (step === "cart") {
    return <CartReview onNext={goInfos} />;
  }

  return (
    <form className={s.layout} onSubmit={submit} noValidate>
      <section className={s.sheet} aria-labelledby="co-title">
        <button type="button" className={s.back} onClick={backToCart}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          Modifier le panier
        </button>
        <div className={s.head}>
          <p className={s.step}>Étape 2 / 3</p>
          <h1 id="co-title" className={s.title}>
            Tes infos
          </h1>
        </div>

        <div className={s.fields}>
          <div className="field">
            <label htmlFor="co-name">Prénom <Req /></label>
            <input id="co-name" className="input" required autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </div>
          <div className="field">
            <label htmlFor="co-phone">
              Téléphone <Req />
            </label>
            <input
              id="co-phone"
              className="input"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="06 12 34 56 78"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          {site.ordering.askEmail && (
            <div className={`field ${s.full}`}>
              <label htmlFor="co-email">E-mail (facultatif)</label>
              <input id="co-email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          )}
          <div className={`field ${s.full}`}>
            <label htmlFor="co-pickup">Retrait</label>
            <select id="co-pickup" className="input" value={pickup} onChange={(e) => setWhen(e.target.value)}>
              {openNow && <option value="asap">Dès que possible{now ? ` (vers ${formatTime(earliestPickup(now))})` : ""}</option>}
              {!openNow && slots.length === 0 && <option value="">Aucun créneau disponible</option>}
              {slots.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </select>
            {!openNow && <small className={s.hint}>Fermé pour le moment : choisis ton heure.</small>}
          </div>
        </div>

        <fieldset ref={allergyField} className={`${s.allergy} ${error && (allergy === null || (allergy === "oui" && !allergies.trim())) ? s.missing : ""}`}>
          <legend>
            Y a-t-il des allergènes à signaler ? <Req />
          </legend>
          {(["non", "oui"] as const).map((v) => (
            <label key={v} className={allergy === v ? s.on : undefined}>
              <input type="radio" name="allergy" checked={allergy === v} onChange={() => (setAllergy(v), setError(null))} />
              {v === "non" ? "Non" : "Oui"}
            </label>
          ))}
          {allergy === "oui" && (
            <div className={s.allergyText}>
              <textarea
                autoFocus
                rows={2}
                className="input"
                maxLength={200}
                aria-label="Allergènes à signaler"
                placeholder="Sans gluten, arachides, lactose…"
                value={allergies}
                onChange={(e) => (setAllergies(e.target.value), setError(null))}
              />
              <small className={s.hint}>
                Allergie grave&nbsp;? Appelle-nous avant de commander&nbsp;: <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>
              </small>
            </div>
          )}
        </fieldset>

        <div className="field">
          <label htmlFor="co-note">Une précision pour la cuisine ?</label>
          <textarea id="co-note" rows={3} className={`input ${s.note}`} maxLength={300} placeholder="Sauce à part, bien cuit…" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>

        <label className={s.terms}>
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>
            J&apos;accepte les{" "}
            <Link href="/cgv" target="_blank">
              conditions de vente
            </Link>{" "}
            et la{" "}
            <Link href="/confidentialite" target="_blank">
              confidentialité
            </Link>
            .
          </span>
        </label>

        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}

        {paused && !error && (
          <p className={s.paused} role="status">
            Commandes en pause. Le site reprend {pausedLabel}.
          </p>
        )}

        <div className={s.mobileTotal}>
          <span>
            <strong>Total</strong> TVA incluse
          </span>
          <strong>{eur(cart.total)}</strong>
        </div>
        <button type="submit" className={s.cta} disabled={busy || paused || !pickup}>
          {busy ? (
            "Ouverture de SumUp…"
          ) : (
            <>
              Commander sur <SumUpLogo className={s.sumup} />
              <Arrow />
            </>
          )}
        </button>
      </section>
      {summary}
    </form>
  );
}
