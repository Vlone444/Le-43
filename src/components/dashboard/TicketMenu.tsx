"use client";

import { useEffect, useRef, useState } from "react";
import { isRealPayment, ticketNumber, type Order } from "@/lib/orders/types";
import { printTicket } from "@/lib/ticket";
import { Icon } from "./icons";
import s from "./dashboard.module.css";

/**
 * Bouton « ⋯ » d'une commande : appeler, imprimer, revenir en arrière, annuler et rembourser.
 * Le ticket lui-même ne garde que l'étape suivante. `onCancel` absent : plus rien à annuler ni à rembourser.
 */
export function TicketMenu({ o, onBack, onCancel }: { o: Order; onBack?: () => void; onCancel?: () => void }) {
  const done = o.status === "completed" || o.status === "cancelled";
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <div className={s.more} ref={box}>
      <button ref={trigger} type="button" className={s.moreBtn} aria-expanded={open} aria-label={`Autres actions pour la commande ${ticketNumber(o.number)}`} onClick={() => setOpen(!open)}>
        <Icon name="more" size={22} />
      </button>
      {open && (
        <div className={s.menu}>
          <a href={`tel:${o.customer.phone.replace(/\s/g, "")}`} onClick={() => setOpen(false)}>
            <Icon name="phone" />
            Appeler {o.customer.name}
          </a>
          <button type="button" onClick={pick(() => printTicket(o))}>
            <Icon name="print" />
            Imprimer le ticket
          </button>
          {onBack && (
            <button type="button" onClick={pick(onBack)}>
              <Icon name="back" />
              {done ? "Remettre en « Prêtes »" : "Remettre en préparation"}
            </button>
          )}
          {onCancel && (
            <button type="button" className={s.red} onClick={pick(onCancel)}>
              <Icon name="close" />
              {done ? "Rembourser le client" : isRealPayment(o) ? "Annuler et rembourser" : "Annuler la commande"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
