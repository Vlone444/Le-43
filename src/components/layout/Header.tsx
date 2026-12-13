"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { lockScroll, unlockScroll } from "@/lib/smooth-scroll-store";
import { Logo } from "./Logo";
import { OpenStatus } from "./OpenStatus";
import s from "./Header.module.css";

const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/commander", label: "La carte" },
  { href: "/#avis", label: "Avis" },
  { href: "/#nous-trouver", label: "Nous trouver" },
];

export function Header() {
  const pathname = usePathname();
  const { count, open, lastAdded } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!lastAdded) return;
    setBump(true);
    const t = window.setTimeout(() => setBump(false), 700);
    return () => window.clearTimeout(t);
  }, [lastAdded]);

  useEffect(() => setMenuOpen(false), [pathname]);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (menuOpen) lockScroll();
    else if (wasOpen.current) unlockScroll();
    wasOpen.current = menuOpen;
  }, [menuOpen]);

  if (pathname.startsWith("/cuisine")) return null;

  return (
    <>
      <header className={`${s.header} ${scrolled || menuOpen ? s.scrolled : ""}`}>
        <div className={`container ${s.inner}`}>
          <Link href="/" className={s.brand} aria-label="Le 43 — accueil">
            <Logo />
          </Link>

          <nav className={s.nav} aria-label="Navigation principale">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`${s.link} ${pathname === n.href ? s.active : ""}`}>
                {n.label}
              </Link>
            ))}
          </nav>

          <div className={s.actions}>
            <OpenStatus />
            <button type="button" className={`${s.cart} ${bump ? s.bump : ""}`} onClick={open} aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
              </svg>
              {count > 0 && <span className={s.badge}>{count}</span>}
            </button>
            <Link href="/commander" className={`btn btn-primary btn-sm ${s.cta}`}>
              Commander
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

      <div id="menu-mobile" className={`${s.mobile} ${menuOpen ? s.mobileOpen : ""}`} aria-hidden={!menuOpen}>
        <nav aria-label="Navigation mobile">
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href} style={{ transitionDelay: `${0.08 + i * 0.06}s` }} onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/commander" className="btn btn-primary btn-block" onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
          Commander maintenant
        </Link>
      </div>
    </>
  );
}
