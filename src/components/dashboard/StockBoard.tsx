"use client";

import { useMemo, useState } from "react";
import { productsById } from "@/content/menu";
import { isProductOut, stockGroups, type StockItem } from "@/lib/shop/state";
import { useDashboard } from "./DashboardShell";
import s from "./dashboard.module.css";

const plain = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").toLowerCase();

/** Un interrupteur par produit, boisson, sauce et supplément. Éteint = « Épuisé » sur le site. */
export function StockBoard() {
  const { shop, setShop, loaded } = useDashboard();
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const out = useMemo(() => new Set(shop.out), [shop.out]);
  const q = plain(query.trim());
  const groups = stockGroups.map((g) => ({ ...g, items: q ? g.items.filter((i) => plain(i.label).includes(q)) : g.items })).filter((g) => g.items.length);
  const missing = stockGroups.flatMap((g) => g.items).filter((i) => out.has(i.key));

  const row = (i: StockItem) => {
    const off = out.has(i.key);
    const product = i.key.startsWith("p:") ? productsById.get(i.key.slice(2)) : undefined;
    // Vendable en théorie, mais quelque chose qu'il contient manque (ex. Box mixte sans frites)
    const blocked = !off && !!product && isProductOut(product, out);
    return (
      <li key={i.key}>
        <button type="button" role="switch" aria-checked={!off} className={s.cell} disabled={!loaded} onClick={() => setShop({ action: "stock", key: i.key, out: !off }).then(setError)}>
          <span className={s.cellText}>
            <strong>{i.label}</strong>
            {off && <small className={s.red}>Épuisé</small>}
            {blocked && <small className={s.red}>Épuisé aussi : il manque un de ses ingrédients</small>}
            {i.key === "p:frites" && !off && <small>Sans frites, les menus et la box mixte sont coupés aussi.</small>}
          </span>
          <span className={s.switch} aria-hidden="true" />
        </button>
      </li>
    );
  };

  return (
    <div className={s.narrow}>
      <h1 className={s.title}>Stock</h1>
      <input type="search" className={`${s.field} ${s.search}`} placeholder="Chercher un produit" aria-label="Chercher dans le stock" value={query} onChange={(e) => setQuery(e.target.value)} />
      {error && (
        <p className={`${s.foot} ${s.red}`} role="alert">
          {error}
        </p>
      )}
      {!q && missing.length > 0 && (
        <section>
          <h2 className={s.groupTitle}>En rupture ({missing.length})</h2>
          <ul className={s.group}>{missing.map(row)}</ul>
        </section>
      )}
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className={s.groupTitle}>{g.title}</h2>
          <ul className={s.group}>{g.items.map(row)}</ul>
          {g.title === "Suppléments" && <p className={s.foot}>Couper un supplément retire seulement l&apos;option. Les plats qui en contiennent restent en vente : coupe-les à part.</p>}
        </section>
      ))}
      {!groups.length && <p className={s.empty}>Rien ne correspond à « {query} ».</p>}
      <p className={s.foot}>Un article éteint est marqué « Épuisé » sur le site jusqu&apos;à ce que tu le rallumes.</p>
    </div>
  );
}
