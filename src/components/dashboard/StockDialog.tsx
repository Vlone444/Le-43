"use client";

import { useEffect, useRef, useState } from "react";
import { dishesWith, missingIngredients, type OutSet } from "@/lib/shop/state";
import { useDashboard } from "./DashboardShell";
import { Icon } from "./icons";
import s from "./dashboard.module.css";

/** Plats à proposer : encore en vente quand l'ingrédient manque, coupés quand il revient. */
export const dishesToAsk = (key: string, out: OutSet, back: boolean) => dishesWith(key).filter((p) => out.has(`p:${p.id}`) === back);

/**
 * Un ingrédient vient d'être coupé (ou remis) : propose de couper (ou de remettre) les plats qui en contiennent.
 * L'ingrédient est déjà enregistré : fermer la fenêtre laisse simplement les plats comme ils sont.
 */
export function StockDialog({ item, back, out, onClose }: { item: { key: string; label: string }; back: boolean; out: OutSet; onClose: () => void }) {
  const { setShop } = useDashboard();
  const ref = useRef<HTMLDialogElement>(null);
  // Liste figée à l'ouverture : elle ne doit pas bouger sous le doigt
  const [dishes] = useState(() => dishesToAsk(item.key, out, back).map((p) => ({ id: p.id, name: p.name, missing: back ? missingIngredients(p, out, item.key) : [] })));
  const [picked, setPicked] = useState(() => new Set(dishes.filter((d) => !d.missing.length).map((d) => d.id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const go = async () => {
    setBusy(true);
    const e = await setShop({ action: "stock", keys: [...picked].map((id) => `p:${id}`), out: !back });
    setBusy(false);
    if (e) setError(e);
    else onClose();
  };

  const n = picked.size;
  return (
    <dialog
      ref={ref}
      className={`${s.dialog} ${s.stockDialog}`}
      aria-labelledby="stock-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2 id="stock-title">{back ? `${item.label} : de retour` : `${item.label} : en rupture`}</h2>
      <p>
        {back
          ? dishes.length === 1
            ? "Ce plat est coupé. Le remettre en vente ?"
            : "Ces plats sont coupés. Lesquels remettre en vente ?"
          : dishes.length === 1
            ? "Ce plat en contient. Le couper aussi ?"
            : `${dishes.length} plats en contiennent. Lesquels couper aussi ?`}
      </p>
      <ul className={s.picks}>
        {dishes.map((d) => (
          <li key={d.id}>
            <button type="button" role="checkbox" aria-checked={picked.has(d.id)} className={s.pick} onClick={() => toggle(d.id)}>
              <span className={s.tick} aria-hidden="true">
                <Icon name="check" size={16} />
              </span>
              <span className={s.cellText}>
                <strong>{d.name}</strong>
                {d.missing.length > 0 && <small className={s.red}>Il manque aussi : {d.missing.join(", ")}</small>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p className={s.red} role="alert">
          {error}
        </p>
      )}
      <div className={s.dialogActions}>
        <button type="button" className={s.secondary} onClick={onClose} disabled={busy}>
          {back ? "Laisser coupés" : "Laisser en vente"}
        </button>
        <button type="button" className={s.primary} onClick={go} disabled={busy || !n}>
          {busy ? "En cours…" : `${back ? "Remettre" : "Couper"} ${n} plat${n > 1 ? "s" : ""}`}
        </button>
      </div>
    </dialog>
  );
}
