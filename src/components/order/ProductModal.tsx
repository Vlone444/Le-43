"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { BADGE_LABELS, productVisual, SANS_GROUP, type OptionGroup, type Product } from "@/content/menu";
import { useShop } from "@/components/shop/ShopProvider";
import { eur } from "@/lib/money";
import { isChoiceOut, isProductOut, soldOutLabel } from "@/lib/shop/state";
import { defaultSelections, isGroupVisible, unitPrice, validateSelections, type Selections } from "@/lib/pricing";
import { lockScroll, unlockScroll } from "@/lib/smooth-scroll-store";
import s from "./ProductModal.module.css";

export function ProductModal({
  product,
  initial,
  initialQty = 1,
  submitLabel = "Ajouter",
  onClose,
  onAdd,
}: {
  product: Product;
  /** Choix pré-sélectionnés (ex. formule « menu ») */
  initial?: Selections;
  /** Quantité de départ (modification d'un article du panier) */
  initialQty?: number;
  /** Libellé du bouton (« Enregistrer » quand on modifie un article du panier) */
  submitLabel?: string;
  onClose: () => void;
  onAdd: (sel: Selections, qty: number) => void;
}) {
  const [selections, setSelections] = useState<Selections>(() => ({ ...defaultSelections(product), ...initial }));
  const [qty, setQty] = useState(initialQty);
  const [tried, setTried] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const groupEls = useRef<Record<string, HTMLFieldSetElement | null>>({});
  /** Groupe qu'on vient de remplir : on descend ensuite tout seul vers l'étape suivante */
  const advanceFrom = useRef<string | null>(null);

  useEffect(() => {
    lockScroll();
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      unlockScroll();
    };
  }, [onClose]);

  const { out } = useShop();
  const soldOut = isProductOut(product, out);
  const errors = useMemo(() => {
    const missing = soldOutLabel(product, selections, out);
    return [...validateSelections(product, selections), ...(missing ? [`« ${missing} » n'est plus disponible : choisis autre chose.`] : [])];
  }, [product, selections, out]);
  const price = unitPrice(product, selections) * qty;

  const visibleGroups = (product.optionGroups ?? []).filter((g) => isGroupVisible(g, selections));

  /** Fait défiler la fiche pour amener un groupe d'options en haut. */
  const scrollToGroup = (id: string) => {
    const box = scroller.current;
    const el = groupEls.current[id];
    if (!box || !el) return;
    // Sur mobile, le bouton ✕ flotte en haut de la fiche : on laisse la place
    const gap = window.matchMedia("(max-width: 700px)").matches ? 76 : 16;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - gap;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
  };

  // Commande guidée : après un choix unique (formule, boisson, sauce…), on passe à l'étape suivante
  useEffect(() => {
    const from = advanceFrom.current;
    if (!from) return;
    advanceFrom.current = null;
    const i = visibleGroups.findIndex((g) => g.id === from);
    const rest = visibleGroups.slice(i + 1);
    const next = rest.find((g) => g.required && !(selections[g.id] ?? []).length) ?? rest[0];
    if (!next) return;
    const t = window.setTimeout(() => scrollToGroup(next.id), 180);
    return () => window.clearTimeout(t);
  });

  const toggle = (g: OptionGroup, choiceId: string) => {
    if (g.type === "single") advanceFrom.current = g.id;
    setSelections((prev) => {
      const cur = prev[g.id] ?? [];
      let next: string[];
      if (g.type === "single") next = [choiceId];
      else if (cur.includes(choiceId)) next = cur.filter((c) => c !== choiceId);
      else if (g.max && cur.length >= g.max) next = cur;
      else next = [...cur, choiceId];
      return { ...prev, [g.id]: next };
    });
  };

  const submit = () => {
    setTried(true);
    if (errors.length) {
      const missing = visibleGroups.find((g) => g.required && !(selections[g.id] ?? []).length);
      const gone = visibleGroups.find((g) => g.choices.some((c) => (selections[g.id] ?? []).includes(c.id) && isChoiceOut(product, g, c, out)));
      if (missing ?? gone) scrollToGroup((missing ?? gone)!.id);
      return;
    }
    onAdd(selections, qty);
  };

  return createPortal(
    <div className={s.root}>
      <div className={s.backdrop} onClick={onClose} />
      <div className={s.wrapper}>
      <button type="button" className={s.close} onClick={onClose} aria-label="Fermer">
        ✕
      </button>
      <div ref={panel} className={s.panel} role="dialog" aria-modal="true" aria-labelledby="pm-title" tabIndex={-1}>
        <div ref={scroller} className={s.scroll} data-lenis-prevent>
          <ProductVisual {...productVisual(product, selections)} illustration={product.illustration} alt={product.name} className={s.visual} sizes="(max-width: 700px) 100vw, 560px" />
          <div className={s.body}>
            {!!product.badges?.length && (
              <div className={s.badges}>
                {product.badges.map((b) => (
                  <span key={b} className={`chip ${b === "signature" || b === "epice" ? "chip-neon-1" : "chip-neon-2"}`}>
                    {BADGE_LABELS[b]}
                  </span>
                ))}
              </div>
            )}
            <h2 id="pm-title" className={s.title}>
              {product.name}
            </h2>
            <p className={s.desc}>{product.description}</p>

            {visibleGroups.map((g, i) => {
              const picked = selections[g.id] ?? [];
              const missing = tried && g.required && picked.length === 0;
              const done = picked.length > 0;
              return (
                <fieldset
                  key={g.id}
                  ref={(el) => {
                    groupEls.current[g.id] = el;
                  }}
                  className={`${s.group} ${missing ? s.missing : ""} ${done ? s.done : ""}`}
                >
                  <legend>
                    <span className={s.lTitle}>
                      <i className={s.num} aria-hidden="true">
                        {done ? "✓" : i + 1}
                      </i>
                      {g.label}
                    </span>
                    <span className={s.req}>{g.required ? "Obligatoire" : g.type === "multi" && g.max ? `${g.max} max` : "Facultatif"}</span>
                  </legend>
                  {g.id === SANS_GROUP ? (
                    <div className={s.sans}>
                      {g.choices.map((c) => (
                        <label key={c.id} className={picked.includes(c.id) ? s.off : undefined}>
                          <input type="checkbox" aria-label={c.label} checked={picked.includes(c.id)} onChange={() => toggle(g, c.id)} />
                          <span>{c.label.replace(/^Sans /, "")}</span>
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M7 7l10 10M17 7L7 17" />
                          </svg>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className={s.choices}>
                      {g.choices.map((c) => {
                        const on = picked.includes(c.id);
                        const gone = isChoiceOut(product, g, c, out);
                        return (
                          <label key={c.id} className={`${s.choice} ${on ? s.on : ""} ${gone ? s.gone : ""}`}>
                            <input type={g.type === "single" ? "radio" : "checkbox"} name={`${product.id}-${g.id}`} checked={on} disabled={gone && !on} onChange={() => toggle(g, c.id)} />
                            <span className={s.mark} aria-hidden="true" />
                            {c.image && (
                              <span className={s.cImg} aria-hidden="true">
                                <Image src={c.image} alt="" fill sizes="32px" />
                              </span>
                            )}
                            <span className={s.cLabel}>{c.label}</span>
                            {gone ? <span className={s.cPrice}>Épuisé</span> : !!c.price && <span className={s.cPrice}>+{eur(c.price)}</span>}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </fieldset>
              );
            })}
          </div>
        </div>

        <div className={s.foot}>
          <div className={s.qty}>
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Diminuer la quantité">
              −
            </button>
            <span aria-live="polite">{qty}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="Augmenter la quantité">
              +
            </button>
          </div>
          <button type="button" className={`btn btn-primary ${s.add}`} onClick={submit} disabled={soldOut}>
            {soldOut ? "Épuisé" : `${submitLabel} · ${eur(price)}`}
          </button>
        </div>
        {tried && errors.length > 0 && (
          <p className={s.error} role="alert">
            {errors[0]}
          </p>
        )}
      </div>
      </div>
    </div>,
    document.body,
  );
}
