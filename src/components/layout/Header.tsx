"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { NeonFood } from "@/components/neon/NeonIcons";
import { categories, categoryHref } from "@/content/menu";
import { fullAddress, hoursForDisplay } from "@/content/site";
import { getLenis, lockScroll, scrollToTarget, unlockScroll } from "@/lib/smooth-scroll-store";
import { Logo } from "./Logo";
import { OpenSign } from "./OpenStatus";
import s from "./Header.module.css";

/** Catégories proposées dans le menu déroulant « La carte » (une page chacune) */
const CARTE = categories;

const LINKS = [
  { href: "/#nous-trouver", label: "Nous trouver" },
  { href: "/contact", label: "Contact" },
  { href: "/infos-pratiques", label: "Infos pratiques" },
];

function scrollToTop() {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(0, { duration: 1 });
  else window.scrollTo({ top: 0, behavior: "smooth" });
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg className={className} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 15l6-6 6 6" />
    </svg>
  );
}

export function Header() {
  const pathname = usePathname();
  const { count, open, lastAdded } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [compact, setCompact] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [carteOpen, setCarteOpen] = useState(false);
  const [bump, setBump] = useState(false);
  const carteRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    // Sur ordinateur, passé le haut de page, la barre s'efface et laisse un bouton menu (façon beevrac)
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      setCompact(window.scrollY > 160);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Signale aux autres éléments collants (vignettes de la carte) que la barre s'est effacée
  useEffect(() => {
    document.documentElement.classList.toggle("header-compact", compact);
    return () => document.documentElement.classList.remove("header-compact");
  }, [compact]);

  useEffect(() => {
    if (!lastAdded) return;
    setBump(true);
    const t = window.setTimeout(() => setBump(false), 700);
    return () => window.clearTimeout(t);
  }, [lastAdded]);

  useEffect(() => {
    setMenuOpen(false);
    setCarteOpen(false);
  }, [pathname]);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (menuOpen) lockScroll();
    else if (wasOpen.current) unlockScroll();
    wasOpen.current = menuOpen;
  }, [menuOpen]);

  // Menu « La carte » : fermeture au clic dehors et avec Échap
  useEffect(() => {
    if (!carteOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!carteRef.current?.contains(e.target as Node)) setCarteOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCarteOpen(false);
        carteRef.current?.querySelector("a")?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [carteOpen]);

  // Ouverture au survol (souris uniquement), avec un petit délai à la sortie
  const hoverOpen = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    setCarteOpen(true);
  }, []);
  const hoverClose = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    closeTimer.current = window.setTimeout(() => setCarteOpen(false), 180);
  }, []);

  if (pathname.startsWith("/cuisine")) return null;

  const showCart = count > 0 || pathname.startsWith("/commander");
  // Sur la carte (ordinateur), pas de boutons flottants : les vignettes de catégories prennent le haut
  const onCarte = pathname === "/commander";
  const hours = hoursForDisplay();

  return (
    <>
      <header className={`${s.header} ${scrolled || menuOpen || carteOpen ? s.scrolled : ""} ${compact ? s.compact : ""}`}>
        <div className={`container ${s.inner}`}>
          <Link href="/" className={s.brand} aria-label="Le 43 — accueil">
            <Logo />
          </Link>

          <nav className={s.nav} aria-label="Navigation principale">
            <div
              ref={carteRef}
              className={s.carte}
              onPointerEnter={hoverOpen}
              onPointerLeave={hoverClose}
              onBlur={(e) => {
                if (!carteRef.current?.contains(e.relatedTarget as Node)) setCarteOpen(false);
              }}
            >
              {/* Clic : toute la carte ; survol ou focus clavier : le menu déroulant */}
              <Link
                href="/commander"
                className={`${s.link} ${s.carteBtn} ${carteOpen || onCarte ? s.active : ""}`}
                aria-haspopup="true"
                onFocus={() => setCarteOpen(true)}
                onClick={(e) => {
                  setCarteOpen(false);
                  if (onCarte) {
                    e.preventDefault();
                    scrollToTop();
                  }
                }}
              >
                La carte
                <Chevron className={`${s.chev} ${carteOpen ? s.chevOpen : ""}`} />
              </Link>
              <div id="menu-carte" className={`${s.panel} ${carteOpen ? s.panelOpen : ""}`} hidden={!carteOpen}>
                <ul>
                  {CARTE.map((c, i) => (
                    <li key={c.id} style={{ ["--i" as string]: i }}>
                      <Link
                        href={categoryHref(c.id)}
                        className={s.item}
                        onClick={(e) => {
                          setCarteOpen(false);
                          if (onCarte) {
                            e.preventDefault();
                            scrollToTarget(`#${c.id}`, 0);
                          }
                        }}
                      >
                        <NeonFood kind={c.illustration} tone={i % 2 ? 2 : 1} className={s.itemIcon} />
                        <strong>{c.name}</strong>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/commander"
                  className={s.all}
                  onClick={(e) => {
                    setCarteOpen(false);
                    if (onCarte) {
                      e.preventDefault();
                      scrollToTop();
                    }
                  }}
                >
                  Toute la carte
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
              </div>
            </div>
            {LINKS.map((n) => (
              <Link key={n.href} href={n.href} className={`${s.link} ${pathname === n.href ? s.active : ""}`}>
                {n.label}
              </Link>
            ))}
          </nav>

          <div className={s.actions}>
            <OpenSign />
            {showCart && (
              <button type="button" className={`${s.cart} ${bump ? s.bump : ""}`} onClick={open} aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" />
                  <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
                </svg>
                {count > 0 && <span className={s.badge}>{count}</span>}
              </button>
            )}
            <Link href="/commander" className={`btn btn-primary btn-sm ${s.cta}`}>
              Se régaler
            </Link>
            <button
              type="button"
              className={`${s.burger} ${menuOpen ? s.burgerOpen : ""}`}
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      {/* Ordinateur : bouton menu flottant quand la barre s'est effacée */}
      <div className={`${s.fabs} ${(compact && !onCarte) || menuOpen ? s.fabsOn : ""}`}>
        <button
          type="button"
          className={`${s.fab} ${menuOpen ? s.fabOpen : ""}`}
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          tabIndex={(compact && !onCarte) || menuOpen ? 0 : -1}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
        {showCart && !menuOpen && (
          <button type="button" className={`${s.fab} ${s.fabCart}`} onClick={open} tabIndex={compact && !onCarte ? 0 : -1} aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}>
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" />
              <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
            </svg>
            {count > 0 && <span className={s.badge}>{count}</span>}
          </button>
        )}
      </div>

      <div id="menu-mobile" className={`${s.mobile} ${menuOpen ? s.mobileOpen : ""}`} aria-hidden={!menuOpen} inert={!menuOpen}>
        <aside className={s.menuInfo} aria-label="Infos pratiques">
          <OpenSign />
          <div>
            <h2>Horaires</h2>
            <ul>
              {hours.map((h) => (
                <li key={h.day}>
                  <span>{h.day}</span>
                  <span>{h.label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Adresse</h2>
            <p>{fullAddress}</p>
          </div>
        </aside>
        <nav aria-label="Navigation mobile">
          <Link href="/commander" style={{ transitionDelay: "0.08s" }} onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
            La carte
          </Link>
          <div className={s.mobileSub} style={{ transitionDelay: "0.12s" }}>
            {CARTE.map((c) => (
              <Link key={c.id} href={categoryHref(c.id)} onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
                {c.name}
              </Link>
            ))}
          </div>
          {LINKS.map((n, i) => (
            <Link key={n.href} href={n.href} style={{ transitionDelay: `${0.16 + i * 0.06}s` }} onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/commander" className="btn btn-primary btn-block" onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
          Se régaler
        </Link>
      </div>
    </>
  );
}
