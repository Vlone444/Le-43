"use client";

import { useRef, useState } from "react";
import { useCart, type CartLine } from "@/components/cart/CartProvider";
import { PaymentLogos } from "@/components/cart/PaymentLogos";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { useShop } from "@/components/shop/ShopProvider";
import { isTestCart, productsById, SANS_GROUP, type Product } from "@/content/menu";
import { mapsDirectionsUrl, site } from "@/content/site";
import { eur } from "@/lib/money";
import { isGroupVisible, type Selections } from "@/lib/pricing";
import { isChoiceOut, type OutSet } from "@/lib/shop/state";
import { ProductModal } from "./ProductModal";
import { UpsellSheet, hasDessert, hasDrink, upsellItems, type UpsellKind } from "./UpsellSheet";
import s from "./CartReview.module.css";

/** Complète les groupes obligatoires qui deviennent visibles (ex. boisson quand on passe en menu). */
function withRequired(product: Product, sel: Selections, out: OutSet): Selections {
  const next = { ...sel };
  for (const g of product.optionGroups ?? []) {
    if (g.type === "single" && g.required && isGroupVisible(g, next) && !(next[g.id] ?? []).length) next[g.id] = [(g.choices.find((c) => !isChoiceOut(product, g, c, out)) ?? g.choices[0]).id];
  }
  return next;
}

const shortLabel = (label: string) => label.split(" : ")[0];

/**
 * Panier final (étape 1 de la commande) : options modifiables directement, suppression par la croix
 * ou en glissant vers la gauche (la quantité se règle dans le panier latéral), retrait rattaché aux articles,
 * récapitulatif collé en bas avec le bouton « Continuer » (le passage chez SumUp n'arrive qu'à l'étape 2).
 */
export function CartReview({ onNext }: { onNext: () => void }) {
  const cart = useCart();
  const [editing, setEditing] = useState<CartLine | null>(null);
  const count = cart.count;
  const { out, pausedLabel } = useShop();
  const test = isTestCart(cart.items);
  const paused = !!pausedLabel && !test;
  const soldOut = cart.lines.some((l) => l.soldOut);
  // Boisson puis dessert proposés avant le paiement s'il n'y en a pas dans le panier (une seule fois chacun)
  const [upsell, setUpsell] = useState<UpsellKind | null>(null);
  const declined = useRef({ boisson: false, dessert: false });
  const proceed = () => {
    if (test) return onNext();
    if (!hasDrink(cart.lines) && !declined.current.boisson && upsellItems("boisson", out).length) return setUpsell("boisson");
    if (!hasDessert(cart.lines) && !declined.current.dessert && upsellItems("dessert", out).length) return setUpsell("dessert");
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

        <a href={mapsDirectionsUrl} target="_blank" rel="noopener noreferrer" className={s.pickup}>
          <svg className={s.pickupIcon} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 10h16l-1.2-4.6A2 2 0 0 0 16.9 4H7.1a2 2 0 0 0-1.9 1.4L4 10Z" />
            <path d="M5 10v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9M9.5 20v-5h5v5" />
          </svg>
          <span>
            Retrait au comptoir, <u>voir l&apos;adresse</u>
            <strong>Prêt en ~{site.ordering.prepMinutes} min</strong>
          </span>
        </a>
      </section>

      <aside className={s.summary} aria-label="Total de la commande">
        <div className={s.totalRow}>
          <span>
            <strong>Total</strong> TVA incluse
          </span>
          <strong>{eur(cart.total)}</strong>
        </div>
        {(paused || soldOut) && (
          <p className={s.blocked} role="status">
            {paused ? `Commandes en pause. Le site reprend ${pausedLabel}.` : "Un article est épuisé. Change-le ou retire-le pour continuer."}
          </p>
        )}
        <button type="button" className={s.cta} onClick={proceed} disabled={paused || soldOut}>
          Continuer
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
        <p className={s.secure}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2.5" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          Paiement sécurisé par {site.payment.provider}
        </p>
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
  const { out } = useShop();
  const product = productsById.get(line.productId);
  const [dx, setDx] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const drag = useRef<{ x: number; y: number; id: number; horizontal: boolean | null } | null>(null);
  if (!product) return null;

  const groups = (product.optionGroups ?? []).filter((g) => isGroupVisible(g, line.selections));
  const singles = groups.filter((g) => g.type === "single");
  const multis = groups.filter((g) => g.type === "multi");
  const picked = (list: typeof multis) => list.flatMap((g) => g.choices.filter((c) => line.selections[g.id]?.includes(c.id)).map((c) => c.label));
  const extras = picked(multis.filter((g) => g.id !== SANS_GROUP));
  const without = picked(multis.filter((g) => g.id === SANS_GROUP)).map((x) => x.replace(/^Sans /, ""));
  const canRemove = multis.some((g) => g.id === SANS_GROUP);
  const more = !canRemove ? multis[0]?.label : multis.length > 1 ? "Ajouter ou enlever un ingrédient" : "Enlever un ingrédient";

  const removeLine = () => {
    setLeaving(true);
    window.setTimeout(() => cart.remove(line.key), 260);
  };

  const setSingle = (groupId: string, choiceId: string) => {
    cart.update(line.key, withRequired(product, { ...line.selections, [groupId]: [choiceId] }, out));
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
        <ProductVisual image={line.image} cutout={line.cutout} illustration={line.illustration} alt={line.name} className={s.thumb} sizes="80px" />
        <div className={s.info}>
          <div className={s.top}>
            <div>
              <h2 className={s.name}>
                {line.quantity > 1 && `${line.quantity} × `}
                {line.name}
              </h2>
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

          {line.soldOut && <p className={s.soldOut}>{line.soldOut === line.name ? "Épuisé" : `Épuisé : ${line.soldOut}`}</p>}

          {singles.length > 0 && (
            <div className={s.controls}>
              {singles.map((g) => (
                <label key={g.id} className={s.select}>
                  <span className="sr-only">{g.label}</span>
                  <select value={line.selections[g.id]?.[0] ?? ""} onChange={(e) => setSingle(g.id, e.target.value)}>
                    {g.choices.map((c) => {
                      const gone = isChoiceOut(product, g, c, out);
                      return (
                        <option key={c.id} value={c.id} disabled={gone}>
                          {shortLabel(c.label)}
                          {gone ? " (épuisé)" : c.price ? ` (+${eur(c.price)})` : ""}
                        </option>
                      );
                    })}
                  </select>
                </label>
              ))}
            </div>
          )}

          {multis.length > 0 && (
            <p className={s.extras}>
              {extras.length > 0 && <span>+ {extras.join(", ")}</span>}
              {without.length > 0 && <span>Sans {without.join(", ")}</span>}
              <button type="button" onClick={onEdit}>
                {extras.length || without.length ? "Modifier" : more}
              </button>
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
