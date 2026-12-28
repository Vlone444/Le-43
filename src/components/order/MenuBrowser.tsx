"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCart } from "@/components/cart/CartProvider";
import { useShop } from "@/components/shop/ShopProvider";
import { NeonFood } from "@/components/neon/NeonIcons";
import {
  BADGE_LABELS,
  categories,
  FEATURED,
  menuPrice,
  productHref,
  productsByCategory,
  productsById,
  type Illustration,
  type Product,
} from "@/content/menu";
import { site } from "@/content/site";
import { eur } from "@/lib/money";
import { defaultSelections, type Selections } from "@/lib/pricing";
import { isProductOut } from "@/lib/shop/state";
import { getLenis, scrollToTarget } from "@/lib/smooth-scroll-store";
import { ProductModal } from "./ProductModal";
import s from "./MenuBrowser.module.css";

/** Photos détourées utilisées tant qu'un produit n'a pas sa propre photo (`image`). */
const CUTOUTS: Partial<Record<Illustration, string>> = {
  burger: site.media.heroBurger,
  pizza: site.media.heroPizza,
  panuozzo: site.media.heroPanuozzo,
};

/** Visuel « façon fast-food » : le produit détouré, posé sur fond clair. */
function Visual({ image, cutout, illustration, alt, sizes }: { image?: string; cutout?: boolean; illustration: Illustration; alt: string; sizes: string }) {
  if (image) return <Image src={image} alt={alt} fill sizes={sizes} className={cutout ? s.img : `${s.img} ${s.real}`} />;
  const cut = CUTOUTS[illustration];
  // eslint-disable-next-line @next/next/no-img-element
  if (cut) return <img src={cut} alt="" className={s.img} loading="lazy" decoding="async" />;
  return (
    <span className={s.plate}>
      <NeonFood kind={illustration} tone={1} />
    </span>
  );
}

/** Rangée défilante à la souris : on attrape, on glisse, et elle continue sur sa lancée. */
function useDragScroll(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let down = false;
    let moved = false;
    let startX = 0;
    let startLeft = 0;
    let lastX = 0;
    let lastT = 0;
    let speed = 0;
    let raf = 0;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      cancelAnimationFrame(raf);
      down = true;
      moved = false;
      startX = lastX = e.clientX;
      startLeft = el.scrollLeft;
      lastT = performance.now();
      speed = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) {
        moved = true;
        el.classList.add(s.dragging);
      }
      if (!moved) return;
      e.preventDefault();
      el.scrollLeft = startLeft - dx;
      const now = performance.now();
      speed = (e.clientX - lastX) / Math.max(now - lastT, 1);
      lastX = e.clientX;
      lastT = now;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      if (!moved) return;
      // Élan : la rangée continue puis ralentit
      let v = -speed * 16;
      const step = () => {
        el.scrollLeft += v;
        v *= 0.94;
        if (Math.abs(v) > 0.4) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      // Laisse passer le « click » qui suit le relâchement sans ouvrir de produit
      window.setTimeout(() => el.classList.remove(s.dragging), 0);
    };
    // Un glisser ne doit pas ouvrir le produit sous la souris
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("dragstart", noDrag);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("dragstart", noDrag);
    };
  }, [ref]);
}

/** « En vedette » : les articles mis en avant sur Uber Eats, dans le même ordre. */
export function Featured() {
  const rowRef = useRef<HTMLOListElement>(null);
  useDragScroll(rowRef);
  const { out } = useShop();
  const items = FEATURED.flatMap((f) => {
    const p = productsById.get(f.id);
    return p && !p.unavailable && !isProductOut(p, out) ? [{ ...f, p }] : [];
  });
  if (!items.length) return null;
  return (
    <section className={s.featured} aria-labelledby="vedette-title">
      <div className="container">
        <h2 id="vedette-title" className={s.featuredTitle} data-reveal>
          En vedette
        </h2>
      </div>
      <ol ref={rowRef} className={`container ${s.featuredRow}`}>
        {items.map(({ p, menu }, i) => {
          const name = !menu ? p.name : `Menu ${p.name.startsWith("Le 43") ? p.name : p.name.charAt(0).toLowerCase() + p.name.slice(1)}`;
          return (
            <li key={`${p.id}-${menu ? "menu" : "seul"}`}>
              <Link href={productHref(p.id, { menu })} className={s.feat}>
                <span className={s.featPhoto}>
                  <Visual image={p.image} cutout={p.cutout} illustration={p.illustration} alt="" sizes="200px" />
                </span>
                {i < 3 && <span className={s.featRank}>N°{i + 1} le plus aimé</span>}
                <strong className={s.featName}>{name}</strong>
                <span className={s.featPrice}>{eur(menu ? menuPrice(p) : p.price)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Toute la carte sur une page : vignettes de catégories, sections, fiche produit, panier. */
export function MenuBrowser() {
  const cart = useCart();
  const { out } = useShop();
  const router = useRouter();
  const params = useSearchParams();
  const [active, setActive] = useState<string>(categories[0].id);
  const [open, setOpen] = useState<{ product: Product; initial?: Selections } | null>(null);
  // Alerte « ajouté au panier » : elle monte, redescend, puis la bannière « Voir le panier » reprend sa place
  const [toast, setToast] = useState<string | null>(null);
  const [toastOn, setToastOn] = useState(false);
  const toastTimer = useRef(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const tabsRef = useRef<HTMLDivElement>(null);

  // ?produit=… ouvre directement la fiche ; &formule=menu coche la formule menu
  useEffect(() => {
    const id = params.get("produit");
    const p = id ? productsById.get(id) : undefined;
    const menu = params.get("formule") === "menu" && p?.optionGroups?.some((g) => g.id === "formule");
    if (p) setOpen({ product: p, initial: menu ? { formule: ["menu"] } : undefined });
  }, [params]);

  // Arrivée par un lien « /commander#pizzas » : aller à la section une fois l'intro finie
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!categories.some((c) => c.id === id)) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const locked = document.documentElement.classList.contains("scroll-locked");
      if ((!locked && getLenis()) || tries > 40) {
        window.clearInterval(timer);
        window.setTimeout(() => scrollToTarget(`#${id}`, 0), 150);
      }
    }, 150);
    return () => window.clearInterval(timer);
  }, []);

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

  // Garder l'onglet actif visible dans la barre (mobile)
  useEffect(() => {
    const bar = tabsRef.current;
    const el = bar?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!el || !bar) return;
    const r = el.getBoundingClientRect();
    const br = bar.getBoundingClientRect();
    bar.scrollTo({ left: bar.scrollLeft + r.left - br.left - (br.width - r.width) / 2, behavior: "smooth" });
  }, [active]);

  const closeModal = useCallback(() => {
    setOpen(null);
    if (params.get("produit")) router.replace("/commander", { scroll: false });
  }, [params, router]);

  // Ajout direct seulement s'il n'y a rien à choisir ; sinon la fiche s'ouvre
  const quickAdd = (p: Product) => {
    if (!p.optionGroups?.length) {
      cart.add(p.id, defaultSelections(p), 1);
      flash(`${p.name} ajouté au panier`);
    } else setOpen({ product: p });
  };

  const flash = (msg: string) => {
    setToast(msg);
    setToastOn(true);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastOn(false), 1900);
  };
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const card = (p: Product, i: number) => {
    const soldOut = isProductOut(p, out);
    return (
      <article key={p.id} className={`${s.card} ${soldOut ? s.soldOut : ""}`} data-reveal style={{ ["--reveal-delay" as string]: `${(i % 4) * 0.05}s` }}>
        <button type="button" className={s.cardBtn} onClick={() => setOpen({ product: p })} aria-label={`Voir ${p.name}${soldOut ? " (épuisé)" : ""}`}>
          <span className={s.photo}>
            <Visual image={p.image} cutout={p.cutout} illustration={p.illustration} alt={p.name} sizes="(max-width: 600px) 50vw, 280px" />
          </span>
          {soldOut ? (
            <span className={s.badges}>
              <span className={`${s.badge} ${s.badgeMuted}`}>Épuisé</span>
            </span>
          ) : (p.badges?.length || p.toConfirm) && (
            <span className={s.badges}>
              {p.badges?.map((b) => (
                <span key={b} className={`${s.badge} ${b === "signature" || b === "epice" ? s.badgeHot : ""}`}>
                  {BADGE_LABELS[b]}
                </span>
              ))}
              {p.toConfirm && <span className={`${s.badge} ${s.badgeMuted}`}>À confirmer</span>}
            </span>
          )}
          <h4 className={s.name}>{p.name}</h4>
        </button>
        <div className={s.foot}>
          <span className={s.price}>{eur(p.price)}</span>
          {!soldOut && (
            <button type="button" className={s.plus} onClick={() => quickAdd(p)} aria-label={`Ajouter ${p.name}`}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          )}
        </div>
      </article>
    );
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
                <Visual image={c.image} cutout={c.cutout} illustration={c.illustration} alt="" sizes="72px" />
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
          // Sous-titres (« Base tomate », « Desserts »…) dans l'ordre de la carte
          const groups = items.reduce<{ title?: string; items: Product[] }[]>((acc, p) => {
            const last = acc[acc.length - 1];
            if (last && last.title === p.section) last.items.push(p);
            else acc.push({ title: p.section, items: [p] });
            return acc;
          }, []);
          return (
            <section key={c.id} id={c.id} className={s.cat} aria-labelledby={`${c.id}-title`}>
              <header className={s.catHead} data-trail={ci % 2 ? "right" : "left"} data-trail-offset="30">
                <h2 id={`${c.id}-title`} data-reveal>
                  {c.name}
                </h2>
                <p data-reveal>{c.tagline}</p>
              </header>
              <div className={c.sideBySide ? s.split : undefined}>
                {groups.map((group) => (
                  <div key={group.title ?? "all"} className={s.group}>
                    {group.title && (
                      <h3 className={s.section} data-reveal>
                        {group.title}
                      </h3>
                    )}
                    <div className={s.grid}>{group.items.map(card)}</div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Au niveau de <body> : sinon le pied de page passe par-dessus en bas de page */}
      {mounted &&
        createPortal(
          <>
            {cart.count > 0 && (
              <button
                type="button"
                className={`${s.cartBar} ${toastOn ? s.cartBarAway : ""}`}
                onClick={cart.open}
                aria-label={`Voir le panier : ${cart.count} article${cart.count > 1 ? "s" : ""}, ${eur(cart.total)}`}
              >
                <span className={s.cartBubble} aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" />
                    <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
                  </svg>
                  <span className={s.cartCount}>{cart.count}</span>
                </span>
                <span className={s.cartLabel}>
                  <strong>Voir le panier</strong>
                  <small>
                    {cart.count} article{cart.count > 1 ? "s" : ""}
                  </small>
                </span>
                <strong className={s.cartTotal}>{eur(cart.total)}</strong>
              </button>
            )}

            <div className={`${s.toast} ${toastOn ? s.toastOn : ""}`} role="status" aria-live="polite">
              {toast && (
                <>
                  <span className={s.toastIcon} aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M6 12.5l4 4L18 8" />
                    </svg>
                  </span>
                  <span className={s.toastText}>{toast}</span>
                </>
              )}
            </div>
          </>,
          document.body,
        )}

      {open && (
        <ProductModal
          key={open.product.id}
          product={open.product}
          initial={open.initial}
          onClose={closeModal}
          onAdd={(sel, qty) => {
            cart.add(open.product.id, sel, qty);
            flash(`${qty > 1 ? `${qty} × ` : ""}${open.product.name} ajouté au panier`);
            closeModal();
          }}
        />
      )}
    </>
  );
}
