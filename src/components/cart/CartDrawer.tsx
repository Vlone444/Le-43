"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { eur } from "@/lib/money";
import { lockScroll, unlockScroll } from "@/lib/smooth-scroll-store";
import { useCart } from "./CartProvider";
import s from "./CartDrawer.module.css";

export function CartDrawer() {
  const { lines, total, count, isOpen, close, setQuantity, remove } = useCart();
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (isOpen) {
      lockScroll();
      closeRef.current?.focus();
    } else if (wasOpen.current) unlockScroll();
    wasOpen.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  useEffect(() => {
    close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (pathname.startsWith("/cuisine")) return null;

  return (
    <div className={`${s.root} ${isOpen ? s.open : ""}`} aria-hidden={!isOpen} inert={!isOpen}>
      <div className={s.backdrop} onClick={close} />
      <aside className={s.panel} role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className={s.head}>
          <h2 id="cart-title">
            Ton panier <span>{count > 0 ? `(${count})` : ""}</span>
          </h2>
          <button ref={closeRef} type="button" className={s.close} onClick={close} aria-label="Fermer le panier">
            ✕
          </button>
        </div>

        {lines.length === 0 ? (
          <div className={s.empty}>
            <p className="script neon-text-2">Encore vide…</p>
            <p>Un smash, un panuozzo ou une pizza ?</p>
            <Link href="/commander" className="btn btn-primary" onClick={close}>
              Voir la carte
            </Link>
          </div>
        ) : (
          <>
            <ul className={s.list} data-lenis-prevent>
              {lines.map((l) => (
                <li key={l.key} className={s.item}>
                  <ProductVisual image={l.image} illustration={l.illustration} alt={l.name} className={s.thumb} sizes="80px" />
                  <div className={s.info}>
                    <div className={s.row}>
                      <strong>{l.name}</strong>
                      <span>{eur(l.total)}</span>
                    </div>
                    {l.options.length > 0 && <p className={s.opts}>{l.options.join(" · ")}</p>}
                    <div className={s.row}>
                      <div className={s.qty}>
                        <button type="button" onClick={() => setQuantity(l.key, l.quantity - 1)} aria-label={`Retirer un ${l.name}`}>
                          −
                        </button>
                        <span aria-live="polite">{l.quantity}</span>
                        <button type="button" onClick={() => setQuantity(l.key, l.quantity + 1)} aria-label={`Ajouter un ${l.name}`}>
                          +
                        </button>
                      </div>
                      <button type="button" className={s.remove} onClick={() => remove(l.key)}>
                        Supprimer
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className={s.foot}>
              <div className={s.total}>
                <span>Total</span>
                <strong>{eur(total)}</strong>
              </div>
              <p className={s.note}>À emporter · retrait au 12 bis rue de la République</p>
              <Link href="/commander/paiement" className="btn btn-primary btn-block" onClick={close}>
                Valider la commande
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
