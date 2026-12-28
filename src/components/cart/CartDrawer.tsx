"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ProductVisual } from "@/components/neon/ProductVisual";
import { site } from "@/content/site";
import { eur } from "@/lib/money";
import { lockScroll, unlockScroll } from "@/lib/smooth-scroll-store";
import { useCart } from "./CartProvider";
import { PaymentLogos, SumUpLogo } from "./PaymentLogos";
import s from "./CartDrawer.module.css";

/**
 * Panier : tiroir à droite sur ordinateur, feuille qui monte du bas sur mobile.
 * Design clair et épuré (pas de néon), total, bouton « Commander », paiement sécurisé et logos en bas.
 */
export function CartDrawer() {
  const { lines, total, count, isOpen, close, setQuantity, remove } = useCart();
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const drag = useRef<{ y: number; id: number } | null>(null);
  const [dragY, setDragY] = useState(0);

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

  // Feuille mobile : on la tire vers le bas par la poignée / l'en-tête pour la fermer
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("button")) return;
    drag.current = { y: e.clientY, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    setDragY(Math.max(0, e.clientY - drag.current.y));
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    if (dragY > 90) close();
    setDragY(0);
  };

  return (
    <div className={`${s.root} ${isOpen ? s.open : ""}`} aria-hidden={!isOpen} inert={!isOpen}>
      <div className={s.backdrop} onClick={close} />
      <aside
        className={`${s.panel} ${dragY ? s.dragging : ""}`}
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <div className={s.head} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span className={s.grip} aria-hidden="true" />
          <h2 id="cart-title">
            Ton panier {count > 0 && <span>({count})</span>}
          </h2>
          <button ref={closeRef} type="button" className={s.close} onClick={close} aria-label="Fermer le panier">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {lines.length === 0 ? (
          <div className={s.empty}>
            <p className={s.emptyTitle}>Ton panier est vide.</p>
            <p>Un smash, un panuozzo ou une pizza ? Parcours la carte et ajoute ce qui te fait envie.</p>
            <Link href="/commander" className={s.cta} onClick={close}>
              Voir la carte
            </Link>
          </div>
        ) : (
          <>
            <div className={s.body} data-lenis-prevent>
              <p className={s.info}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M8 12.5l2.6 2.5L16 9.5" />
                </svg>
                <span>
                  À emporter · prêt en ~{site.ordering.prepMinutes} min au {site.address.street}
                </span>
              </p>
              <ul className={s.list}>
                {lines.map((l) => (
                  <li key={l.key} className={s.item}>
                    <ProductVisual image={l.image} cutout={l.cutout} illustration={l.illustration} alt={l.name} className={s.thumb} sizes="88px" />
                    <div className={s.main}>
                      <div className={s.row}>
                        <strong className={s.name}>{l.name}</strong>
                        <span className={s.price}>{eur(l.total)}</span>
                      </div>
                      {l.options.length > 0 && <p className={s.opts}>{l.options.join(" · ")}</p>}
                      {l.soldOut && <p className={s.soldOut}>{l.soldOut === l.name ? "Épuisé" : `Épuisé : ${l.soldOut}`}</p>}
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
                        <button type="button" className={s.remove} onClick={() => remove(l.key)} aria-label={`Supprimer ${l.name} du panier`}>
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className={s.foot}>
              <div className={s.total}>
                <span>Total</span>
                <strong>{eur(total)}</strong>
              </div>
              <Link href="/commander/paiement" className={s.cta} onClick={close}>
                Commander sur <SumUpLogo className={s.sumup} />
              </Link>
              <p className={s.secure}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="5" y="10.5" width="14" height="10" rx="2" />
                  <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
                </svg>
                Paiement sécurisé par {site.payment.provider}
              </p>
              <PaymentLogos methods={site.payment.methods} className={s.logos} />
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
