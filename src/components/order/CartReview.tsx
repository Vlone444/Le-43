"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useCart, type CartLine } from "@/components/cart/CartProvider";
import { PaymentLogos, SumUpLogo } from "@/components/cart/PaymentLogos";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { isTestCart, productsById, type Product } from "@/content/menu";
import { site } from "@/content/site";
import { eur } from "@/lib/money";
import { isGroupVisible, type Selections } from "@/lib/pricing";
import { ProductModal } from "./ProductModal";
import { UpsellSheet, hasDessert, hasDrink, type UpsellKind } from "./UpsellSheet";
import s from "./CartReview.module.css";

/** Complète les groupes obligatoires qui deviennent visibles (ex. boisson quand on passe en menu). */
function withRequired(product: Product, sel: Selections): Selections {
  const out = { ...sel };
  for (const g of product.optionGroups ?? []) {
    if (g.type === "single" && g.required && isGroupVisible(g, out) && !(out[g.id] ?? []).length) out[g.id] = [g.choices[0].id];
  }
  return out;
}

const shortLabel = (label: string) => label.split(" : ")[0];

/**
 * Panier final (étape 1 de la commande) : options et quantité modifiables directement,
 * suppression en glissant vers la gauche ou avec la quantité 0, retrait rattaché aux articles,
 * récapitulatif collé en bas avec le bouton « Commander ».
 */
export function CartReview({ onNext, closedNote }: { onNext: () => void; closedNote?: string | null }) {
  const cart = useCart();
  const [editing, setEditing] = useState<CartLine | null>(null);
  const count = cart.count;
  // Boisson puis dessert proposés avant le paiement s'il n'y en a pas dans le panier (une seule fois chacun)
  const [upsell, setUpsell] = useState<UpsellKind | null>(null);
  const declined = useRef({ boisson: false, dessert: false });
  const proceed = () => {
    if (isTestCart(cart.items)) return onNext();
    if (!hasDrink(cart.lines) && !declined.current.boisson) return setUpsell("boisson");
    if (!hasDessert(cart.lines) && !declined.current.dessert) return setUpsell("dessert");
    setUpsell(null);
    onNext();
  };
  const decline = (kind: UpsellKind) => {
    declined.current[kind] = true;
    proceed();
  };

  return (
    <div className={s.wrap}>
      <section className={s.sheet} aria-labelledby="cart-review-title">
        <header className={s.head}>
          <p className={s.step}>Étape 1 / 3</p>
          <h1 id="cart-review-title">
            Ton panier <span>{count > 0 && `(${count} article${count > 1 ? "s" : ""})`}</span>
          </h1>
        </header>

        <ul className={s.list}>
          {cart.lines.map((l) => (
            <Item key={l.key} line={l} onEdit={() => setEditing(l)} />
          ))}
        </ul>

        <Link href="/infos-pratiques#venir" className={s.pickup}>
          <svg className={s.pickupIcon} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 10h16l-1.2-4.6A2 2 0 0 0 16.9 4H7.1a2 2 0 0 0-1.9 1.4L4 10Z" />
            <path d="M5 10v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9M9.5 20v-5h5v5" />
          </svg>
          <span>
            Retrait au comptoir au {site.name}, {site.address.street}.
            <strong> Prêt en ~{site.ordering.prepMinutes} min</strong>
          </span>
          <svg className={s.chev} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>

        <p className={s.swipeHint}>Astuce : glisse un article vers la gauche pour le retirer.</p>
      </section>

      <aside className={s.summary} aria-label="Total de la commande">
        <div className={s.lineRow}>
          <span>Retrait au comptoir</span>
          <span>Gratuit</span>
        </div>
        <div className={s.totalRow}>
          <span>
            <strong>Total</strong> TVA incluse
          </span>
          <strong>{eur(cart.total)}</strong>
        </div>
        {closedNote && <p className={s.closed}>{closedNote}</p>}
        <button type="button" className={s.cta} onClick={proceed}>
          Commander sur <SumUpLogo className={s.sumup} />
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
        <p className={s.hint}>Heure de retrait et paiement à l&apos;étape suivante.</p>
        <PaymentLogos methods={site.payment.methods} className={s.logos} />
      </aside>

      {upsell && (
        <UpsellSheet kind={upsell} onNo={() => decline(upsell)} onContinue={proceed} onClose={() => setUpsell(null)} />
      )}

      {editing && productsById.get(editing.productId) && (
        <ProductModal
          key={editing.key}
          product={productsById.get(editing.productId)!}
          initial={editing.selections}
          initialQty={editing.quantity}
          submitLabel="Enregistrer"
          onClose={() => setEditing(null)}
          onAdd={(sel, qty) => {
            cart.update(editing.key, sel, qty);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function Item({ line, onEdit }: { line: CartLine; onEdit: () => void }) {
  const cart = useCart();
  const product = productsById.get(line.productId);
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const drag = useRef<{ x: number; y: number; id: number; horizontal: boolean | null } | null>(null);
  if (!product) return null;

  const groups = (product.optionGroups ?? []).filter((g) => isGroupVisible(g, line.selections));
  const singles = groups.filter((g) => g.type === "single");
  const multis = groups.filter((g) => g.type === "multi");
  const extras = multis.flatMap((g) => (line.selections[g.id] ?? []).map((id) => g.choices.find((c) => c.id === id)?.label).filter(Boolean));

  const removeLine = () => {
    setLeaving(true);
    window.setTimeout(() => cart.remove(line.key), 260);
  };

  const setSingle = (groupId: string, choiceId: string) => {
    cart.update(line.key, withRequired(product, { ...line.selections, [groupId]: [choiceId] }));
  };

  // Glisser vers la gauche (doigt ou stylet) pour supprimer
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("select,button,a")) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, horizontal: null };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (d.horizontal === null && Math.hypot(mx, my) > 8) {
      d.horizontal = Math.abs(mx) > Math.abs(my);
      if (d.horizontal) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (d.horizontal) setDx(Math.min(0, mx));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.horizontal) return;
    if (dx < -110) removeLine();
    else setDx(0);
  };

  return (
    <li className={`${s.item} ${leaving ? s.leaving : ""}`}>
      {(dx < 0 || leaving) && (
        <div className={s.behind} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
          </svg>
          Supprimer
        </div>
      )}
      <div
        className={`${s.row} ${dx ? s.dragging : ""}`}
        style={{ transform: leaving ? "translateX(-110%)" : dx ? `translateX(${dx}px)` : undefined }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <ProductVisual image={line.image} cutout={line.cutout} illustration={line.illustration} alt={line.name} className={s.thumb} sizes="(max-width: 700px) 96px, 120px" />
        <div className={s.info}>
          <div className={s.top}>
            <div>
              <h2 className={s.name}>{line.name}</h2>
              <p className={s.price}>
                {eur(line.total)}
                {line.quantity > 1 && <small> · {eur(line.unitPrice)} l&apos;unité</small>}
              </p>
            </div>
            <button type="button" className={s.remove} onClick={removeLine} aria-label={`Retirer ${line.name} du panier`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className={s.controls}>
            {singles.map((g) => (
              <label key={g.id} className={s.select}>
                <span className="sr-only">{g.label}</span>
                <select value={line.selections[g.id]?.[0] ?? ""} onChange={(e) => setSingle(g.id, e.target.value)}>
                  {g.choices.map((c) => (
                    <option key={c.id} value={c.id}>
                      {shortLabel(c.label)}
                      {c.price ? ` (+${eur(c.price)})` : ""}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label className={s.select}>
              <span className="sr-only">Quantité</span>
              <select
                value={line.quantity}
                onChange={(e) => {
                  const q = Number(e.target.value);
                  if (q === 0) removeLine();
                  else cart.setQuantity(line.key, q);
                }}
              >
                {Array.from({ length: 21 }, (_, q) => (
                  <option key={q} value={q}>
                    {q === 0 ? "0 (retirer)" : `Qté : ${q}`}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {multis.length > 0 && (
            <p className={s.extras}>
              <span>{extras.length ? `+ ${extras.join(", ")}` : "Sans supplément"}</span>
              <button type="button" onClick={onEdit}>
                {extras.length ? "Modifier" : "Ajouter"}
              </button>
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
