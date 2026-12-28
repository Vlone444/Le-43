"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useShop } from "@/components/shop/ShopProvider";
import { productsById, productVisual } from "@/content/menu";
import { soldOutLabel } from "@/lib/shop/state";
import { cleanSelections, optionLabels, unitPrice, validateSelections, type CartItemInput, type Selections } from "@/lib/pricing";

export type CartItem = CartItemInput & { key: string };

export type CartLine = CartItem & {
  name: string;
  unitPrice: number;
  total: number;
  options: string[];
  illustration: NonNullable<ReturnType<typeof productsById.get>>["illustration"];
  image?: string;
  cutout?: boolean;
  /** Ce qui est épuisé dans cet article (le produit ou un choix), sinon null */
  soldOut: string | null;
};

type CartContextValue = {
  items: CartItem[];
  lines: CartLine[];
  count: number;
  total: number;
  ready: boolean;
  add: (productId: string, selections: Selections, quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  /** Change les options (et la quantité) d'un article ; fusionne avec une ligne identique s'il y en a une */
  update: (key: string, selections: Selections, quantity?: number) => void;
  clear: () => void;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  lastAdded: number;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "le43-cart-v1";

function sameSelections(a: Selections, b: Selections) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const x = [...(a[k] ?? [])].sort().join("|");
    const y = [...(b[k] ?? [])].sort().join("|");
    if (x !== y) return false;
  }
  return true;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { out } = useShop();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        // On ne garde que les articles encore valides (la carte a pu changer)
        setItems(
          parsed.filter((it) => {
            const p = productsById.get(it.productId);
            return p && !p.unavailable && validateSelections(p, it.selections).length === 0;
          }),
        );
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, ready]);

  const add = useCallback((productId: string, selections: Selections, quantity: number) => {
    const product = productsById.get(productId);
    if (!product) return;
    const clean = cleanSelections(product, selections);
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId && sameSelections(i.selections, clean));
      if (existing) return prev.map((i) => (i === existing ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i));
      return [...prev, { key: crypto.randomUUID(), productId, selections: clean, quantity }];
    });
    setLastAdded(Date.now());
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) => (quantity <= 0 ? prev.filter((i) => i.key !== key) : prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(20, quantity) } : i))));
  }, []);

  const remove = useCallback((key: string) => setItems((prev) => prev.filter((i) => i.key !== key)), []);

  const update = useCallback((key: string, selections: Selections, quantity?: number) => {
    setItems((prev) => {
      const line = prev.find((i) => i.key === key);
      const product = line && productsById.get(line.productId);
      if (!line || !product) return prev;
      const clean = cleanSelections(product, selections);
      if (validateSelections(product, clean).length) return prev;
      const qty = Math.min(20, Math.max(1, quantity ?? line.quantity));
      const twin = prev.find((i) => i.key !== key && i.productId === line.productId && sameSelections(i.selections, clean));
      if (twin) {
        return prev
          .filter((i) => i.key !== key)
          .map((i) => (i === twin ? { ...i, quantity: Math.min(20, i.quantity + qty) } : i));
      }
      return prev.map((i) => (i.key === key ? { ...i, selections: clean, quantity: qty } : i));
    });
  }, []);
  const clear = useCallback(() => setItems([]), []);

  const lines = useMemo<CartLine[]>(
    () =>
      items.flatMap((it) => {
        const p = productsById.get(it.productId);
        if (!p) return [];
        const unit = unitPrice(p, it.selections);
        return [{ ...it, name: p.name, unitPrice: unit, total: unit * it.quantity, options: optionLabels(p, it.selections), illustration: p.illustration, ...productVisual(p, it.selections), soldOut: soldOutLabel(p, it.selections, out) }];
      }),
    [items, out],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      lines,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      total: lines.reduce((s, l) => s + l.total, 0),
      ready,
      add,
      setQuantity,
      remove,
      update,
      clear,
      isOpen,
      open: () => setOpen(true),
      close: () => setOpen(false),
      lastAdded,
    }),
    [items, lines, ready, add, setQuantity, remove, update, clear, isOpen, lastAdded],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans <CartProvider>");
  return ctx;
}
