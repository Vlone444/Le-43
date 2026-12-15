"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { NeonFood } from "@/components/neon/NeonIcons";
import {
  BADGE_LABELS,
  categories,
  categoriesById,
  categoryHref,
  productsByCategory,
  productsById,
  type CategoryId,
  type Illustration,
  type Product,
} from "@/content/menu";
import { site } from "@/content/site";
import { eur } from "@/lib/money";
import { defaultSelections, validateSelections } from "@/lib/pricing";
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

/** Vignettes de catégories (photo + nom) : une page par catégorie, collées sous l'en-tête. */
function CategoryTabs({ active }: { active: CategoryId }) {
  const tabsRef = useRef<HTMLElement>(null);

  // Garder l'onglet actif visible dans la barre (mobile)
  useEffect(() => {
    const bar = tabsRef.current;
    const el = bar?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!el || !bar) return;
    const r = el.getBoundingClientRect();
    const br = bar.getBoundingClientRect();
    bar.scrollLeft += r.left - br.left - (br.width - r.width) / 2;
  }, [active]);

  return (
    <div className={s.tabsBar}>
      <nav ref={tabsRef} className={`container ${s.tabs}`} aria-label="Catégories de la carte">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={categoryHref(c.id)}
            scroll={false}
            data-cat={c.id}
            aria-current={active === c.id ? "page" : undefined}
            className={`${s.tab} ${active === c.id ? s.tabOn : ""}`}
          >
            <span className={s.tabImg} aria-hidden="true">
              <Visual illustration={c.illustration} alt="" sizes="72px" />
            </span>
            <span className={s.tabLabel}>{c.name}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** Accueil de la carte : une grande vignette par catégorie, chacune mène à sa page. */
export function CategoryGrid() {
  const router = useRouter();

  // Anciens liens « /commander#pizzas » : on renvoie vers la page de la catégorie
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const c = categoriesById.get(id as CategoryId) ?? (id === "desserts" ? categoriesById.get("accompagnements-desserts") : undefined);
    if (c) router.replace(categoryHref(c.id));
  }, [router]);

  return (
    <nav className={`container ${s.catGrid}`} aria-label="Catégories de la carte">
      {categories.map((c, i) => {
        const n = productsByCategory(c.id).length;
        return (
          <Link key={c.id} href={categoryHref(c.id)} className={s.catCard} data-reveal style={{ ["--reveal-delay" as string]: `${(i % 3) * 0.06}s` }}>
            <span className={s.catPhoto}>
              <Visual illustration={c.illustration} alt="" sizes="(max-width: 600px) 50vw, 360px" />
            </span>
            <span className={s.catText}>
              <strong>{c.name}</strong>
              <small>{c.tagline}</small>
            </span>
            <span className={s.catFoot}>
              <span>
                {n} produit{n > 1 ? "s" : ""}
              </span>
              <span className={s.catGo} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Page d'une catégorie : vignettes, produits, fiche produit, panier. */
export function MenuBrowser({ categoryId }: { categoryId: CategoryId }) {
  const cart = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const category = categoriesById.get(categoryId)!;
  const items = productsByCategory(categoryId);
  const index = categories.findIndex((c) => c.id === categoryId);
  const prev = categories[index - 1];
  const next = categories[index + 1];

  // ?produit=… ouvre directement la fiche (lien « Je le veux » de l'accueil)
  useEffect(() => {
    const id = params.get("produit");
    const p = id ? productsById.get(id) : undefined;
    if (p) setOpen(p);
  }, [params]);

  const closeModal = useCallback(() => {
    setOpen(null);
    if (params.get("produit")) router.replace(pathname, { scroll: false });
  }, [params, pathname, router]);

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
      <CategoryTabs active={categoryId} />

      <div className="container">
        <section className={s.cat} aria-label={category.name}>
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
                  <h2 className={s.name}>{p.name}</h2>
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
          {!items.length && <p className={s.empty}>Bientôt de retour sur la carte.</p>}
        </section>

        {/* Catégorie précédente / suivante */}
        <nav className={s.pager} aria-label="Autres catégories">
          {prev ? (
            <Link href={categoryHref(prev.id)} className={`${s.pageLink} ${s.pagePrev}`}>
              <small>Précédent</small>
              <strong>{prev.name}</strong>
            </Link>
          ) : (
            <Link href="/commander" className={`${s.pageLink} ${s.pagePrev}`}>
              <small>Retour</small>
              <strong>Toute la carte</strong>
            </Link>
          )}
          {next ? (
            <Link href={categoryHref(next.id)} className={`${s.pageLink} ${s.pageNext}`}>
              <small>Suivant</small>
              <strong>{next.name}</strong>
            </Link>
          ) : (
            <Link href="/commander" className={`${s.pageLink} ${s.pageNext}`}>
              <small>Retour</small>
              <strong>Toute la carte</strong>
            </Link>
          )}
        </nav>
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
