"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { productsById, productVisual, type Product } from "@/content/menu";
import { useShop } from "@/components/shop/ShopProvider";
import { eur } from "@/lib/money";
import { isChoiceOut, isProductOut, type OutSet } from "@/lib/shop/state";
import { isGroupVisible, defaultSelections, type Selections } from "@/lib/pricing";
import s from "./UpsellSheet.module.css";

export type UpsellKind = "boisson" | "dessert";

const COPY: Record<UpsellKind, { title: string; text: string; ids: string[] }> = {
  boisson: {
    title: "Une boisson avec ça ?",
    text: "Ajoute-la maintenant, elle sera prête avec ta commande.",
    ids: ["canette", "eau", "red-bull"],
  },
  dessert: {
    title: "Un petit dessert ?",
    text: "Pour finir sur une note sucrée.",
    ids: ["fondant", "tarte-citron", "tarte-milka", "tarte-daim"],
  },
};

/** Une boisson est déjà dans le panier : canette/eau/Red Bull, ou la boisson d'un menu ou d'une formule pizza. */
export function hasDrink(lines: { productId: string; selections: Selections }[]) {
  return lines.some((l) => {
    const p = productsById.get(l.productId);
    if (!p) return false;
    if (p.category === "boissons") return true;
    return (p.optionGroups ?? []).some((g) => /^boisson\d?$/.test(g.id) && isGroupVisible(g, l.selections) && (l.selections[g.id] ?? []).length > 0);
  });
}

export function hasDessert(lines: { productId: string }[]) {
  return lines.some((l) => productsById.get(l.productId)?.section === "Desserts");
}

/** Produits encore disponibles à proposer (aucun : la proposition est sautée). */
export function upsellItems(kind: UpsellKind, out: OutSet) {
  return COPY[kind].ids.map((id) => productsById.get(id)).filter((p): p is Product => !!p && !p.unavailable && !isProductOut(p, out));
}

/**
 * Proposition de dernière minute avant le paiement : une boisson, puis un dessert, quand le panier n'en contient pas.
 * « Non merci » passe à la suite ; une fois un article ajouté, le bouton devient « Continuer ».
 */
export function UpsellSheet({ kind, onNo, onContinue, onClose }: { kind: UpsellKind; onNo: () => void; onContinue: () => void; onClose: () => void }) {
  const cart = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const { out } = useShop();
  const { title, text } = COPY[kind];
  const items = upsellItems(kind, out);
  const added = kind === "boisson" ? hasDrink(cart.lines) : hasDessert(cart.lines);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby="upsell-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={s.body}>
        <span className={s.grip} aria-hidden="true" />
        <button type="button" className={s.close} onClick={onClose} aria-label="Fermer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <h2 id="upsell-title">{title}</h2>
        <p className={s.text}>{text}</p>
        <ul className={s.list} data-lenis-prevent>
          {items.map((p) => (
            <Row key={p.id} product={p} />
          ))}
        </ul>
        {added ? (
          <button type="button" className={s.cta} onClick={onContinue}>
            Continuer
          </button>
        ) : (
          <button type="button" className={`${s.cta} ${s.light}`} onClick={onNo}>
            Non merci
          </button>
        )}
      </div>
    </dialog>
  );
}

function Row({ product }: { product: Product }) {
  const cart = useCart();
  const { out } = useShop();
  const flavour = (product.optionGroups ?? []).find((g) => g.type === "single");
  const left = (flavour?.choices ?? []).filter((c) => !isChoiceOut(product, flavour!, c, out));
  const [picked, setSel] = useState<Selections>(() => defaultSelections(product));
  // Le parfum choisi vient de s'épuiser : on passe au premier encore disponible
  const sel = flavour && left.length && !left.some((c) => c.id === picked[flavour.id]?.[0]) ? { ...picked, [flavour.id]: [left[0].id] } : picked;
  const extra = flavour ? (flavour.choices.find((c) => c.id === sel[flavour.id]?.[0])?.price ?? 0) : 0;
  const visual = productVisual(product, sel);
  const inCart = cart.lines.filter((l) => l.productId === product.id).reduce((n, l) => n + l.quantity, 0);

  return (
    <li className={s.row}>
      <ProductVisual image={visual.image} cutout={visual.cutout} illustration={product.illustration} alt="" className={s.thumb} sizes="72px" />
      <div className={s.name}>
        <strong>{product.name}</strong>
        {flavour ? (
          <label className={s.select}>
            <span className="sr-only">{flavour.label}</span>
            <select value={sel[flavour.id]?.[0] ?? ""} onChange={(e) => setSel({ ...sel, [flavour.id]: [e.target.value] })}>
              {left.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <small>{product.description}</small>
        )}
      </div>
      <span className={s.price}>{eur(product.price + extra)}</span>
      <button type="button" className={s.add} onClick={() => cart.add(product.id, sel, 1)} aria-label={`Ajouter ${product.name}`}>
        {inCart > 0 ? `+1 (${inCart})` : "Ajouter"}
      </button>
    </li>
  );
}
