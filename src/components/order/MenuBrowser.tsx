"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { NeonFood } from "@/components/neon/NeonIcons";
import { BADGE_LABELS, categories, productsByCategory, productsById, type Illustration, type Product } from "@/content/menu";
import { site } from "@/content/site";
import { eur } from "@/lib/money";
import { defaultSelections, validateSelections } from "@/lib/pricing";
import { scrollToTarget } from "@/lib/smooth-scroll-store";
import { ProductModal } from "./ProductModal";
import s from "./MenuBrowser.module.css";

/** Photos détourées utilisées tant qu'un produit n'a pas sa propre photo (`image`). */
const CUTOUTS: Partial<Record<Illustration, string>> = {
  burger: site.media.heroBurger,
  pizza: site.media.heroPizza,
  panuozzo: site.media.heroPanuozzo,
};

/** Visuel « façon fast-food » : le produit détouré, posé sur fond clair. */
function Visual({ image, illustration, alt, sizes }: { image?: string; illustration: Illustration; alt: string; sizes: string }) {
  if (image) return <Image src={image} alt={alt} fill sizes={sizes} className={s.img} />;
  const cut = CUTOUTS[illustration];
  // eslint-disable-next-line @next/next/no-img-element
  if (cut) return <img src={cut} alt="" className={s.img} loading="lazy" decoding="async" />;
  return (
    <span className={s.plate}>
      <NeonFood kind={illustration} tone={1} />
    </span>
  );
}

export function MenuBrowser() {
  const cart = useCart();
  const router = useRouter();
  const params = useSearchParams();
  const [active, setActive] = useState<string>(categories[0].id);
  const [open, setOpen] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  // ?produit=… ouvre directement la fiche (lien « Je le veux » de l'accueil)
  useEffect(() => {
    const id = params.get("produit");
    const p = id ? productsById.get(id) : undefined;
    if (p) setOpen(p);
  }, [params]);

  // Onglet actif selon la section visible
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setActive(vis.target.id);
      },
      { rootMargin: "-220px 0px -55% 0px" },
    );
    categories.forEach((c) => {
      const el = document.getElementById(c.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  // Garder l'onglet actif visible dans la barre
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active]);

  const closeModal = useCallback(() => {
    setOpen(null);
    if (params.get("produit")) router.replace("/commander", { scroll: false });
  }, [params, router]);

  const quickAdd = (p: Product) => {
    const sel = defaultSelections(p);
    if (validateSelections(p, sel).length === 0 && !(p.optionGroups ?? []).some((g) => g.type === "multi")) {
      cart.add(p.id, sel, 1);
      flash(`${p.name} ajouté au panier`);
    } else setOpen(p);
  };

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  return (
    <>
      {/* Catégories en vignettes (photo + nom), collées sous l'en-tête */}
      <div className={s.tabsBar}>
        <div ref={tabsRef} className={`container ${s.tabs}`} role="tablist" aria-label="Catégories">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active === c.id}
              data-cat={c.id}
              className={`${s.tab} ${active === c.id ? s.tabOn : ""}`}
              onClick={() => scrollToTarget(`#${c.id}`, 0)}
            >
              <span className={s.tabImg} aria-hidden="true">
                <Visual illustration={c.illustration} alt="" sizes="72px" />
              </span>
              <span className={s.tabLabel}>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="container">
        {categories.map((c, ci) => {
          const items = productsByCategory(c.id);
          if (!items.length) return null;
          return (
            <section key={c.id} id={c.id} className={s.cat} aria-labelledby={`${c.id}-title`}>
              <header className={s.catHead} data-trail={ci % 2 ? "right" : "left"} data-trail-offset="30">
                <h2 id={`${c.id}-title`} data-reveal>
                  {c.name}
                </h2>
                <p data-reveal>{c.tagline}</p>
              </header>
              <div className={s.grid}>
                {items.map((p, i) => (
                  <article key={p.id} className={s.card} data-reveal style={{ ["--reveal-delay" as string]: `${(i % 4) * 0.05}s` }}>
                    <button type="button" className={s.cardBtn} onClick={() => setOpen(p)} aria-label={`Voir ${p.name}`}>
                      <span className={s.photo}>
                        <Visual image={p.image} illustration={p.illustration} alt={p.name} sizes="(max-width: 600px) 50vw, 280px" />
                      </span>
                      {(p.badges?.length || p.toConfirm) && (
                        <span className={s.badges}>
                          {p.badges?.map((b) => (
                            <span key={b} className={`${s.badge} ${b === "signature" || b === "epice" ? s.badgeHot : ""}`}>
                              {BADGE_LABELS[b]}
                            </span>
                          ))}
                          {p.toConfirm && <span className={`${s.badge} ${s.badgeMuted}`}>À confirmer</span>}
                        </span>
                      )}
                      <h3 className={s.name}>{p.name}</h3>
                    </button>
                    <div className={s.foot}>
                      <span className={s.price}>{eur(p.price)}</span>
                      <button type="button" className={s.plus} onClick={() => quickAdd(p)} aria-label={`Ajouter ${p.name}`}>
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {cart.count > 0 && (
        <button type="button" className={s.mobileCart} onClick={cart.open}>
          <span>
            Voir le panier · {cart.count} article{cart.count > 1 ? "s" : ""}
          </span>
          <strong>{eur(cart.total)}</strong>
        </button>
      )}

      <div className={`${s.toast} ${toast ? s.toastOn : ""}`} role="status" aria-live="polite">
        {toast && (
          <>
            <span>✓ {toast}</span>
            <button type="button" onClick={cart.open}>
              Voir le panier
            </button>
          </>
        )}
      </div>

      {open && (
        <ProductModal
          key={open.id}
          product={open}
          onClose={closeModal}
          onAdd={(sel, qty) => {
            cart.add(open.id, sel, qty);
            flash(`${qty > 1 ? `${qty} × ` : ""}${open.name} ajouté au panier`);
            closeModal();
          }}
        />
      )}
    </>
  );
}
