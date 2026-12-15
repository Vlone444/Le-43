"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { BADGE_LABELS, productVisual, type OptionGroup, type Product } from "@/content/menu";
import { eur } from "@/lib/money";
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

  const errors = useMemo(() => validateSelections(product, selections), [product, selections]);
  const price = unitPrice(product, selections) * qty;

  const toggle = (g: OptionGroup, choiceId: string) => {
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
    if (errors.length) return;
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
        <div className={s.scroll} data-lenis-prevent>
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

            {(product.optionGroups ?? []).filter((g) => isGroupVisible(g, selections)).map((g) => {
              const picked = selections[g.id] ?? [];
              const missing = tried && g.required && picked.length === 0;
              return (
                <fieldset key={g.id} className={`${s.group} ${missing ? s.missing : ""}`}>
                  <legend>
                    {g.label}
                    <span>{g.required ? "Obligatoire" : g.type === "multi" && g.max ? `${g.max} max` : "Facultatif"}</span>
                  </legend>
                  <div className={s.choices}>
                    {g.choices.map((c) => {
                      const on = picked.includes(c.id);
                      return (
                        <label key={c.id} className={`${s.choice} ${on ? s.on : ""}`}>
                          <input type={g.type === "single" ? "radio" : "checkbox"} name={`${product.id}-${g.id}`} checked={on} onChange={() => toggle(g, c.id)} />
                          <span className={s.mark} aria-hidden="true" />
                          {c.image && (
                            <span className={s.cImg} aria-hidden="true">
                              <Image src={c.image} alt="" fill sizes="32px" />
                            </span>
                          )}
                          <span className={s.cLabel}>{c.label}</span>
                          {!!c.price && <span className={s.cPrice}>+{eur(c.price)}</span>}
                        </label>
                      );
                    })}
                  </div>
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
          <button type="button" className={`btn btn-primary ${s.add}`} onClick={submit}>
            {submitLabel} · {eur(price)}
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
