"use client";

import { useEffect, useState } from "react";
import { addDays, formatDayKey, serviceDay } from "@/lib/hours";
import { useShop } from "./ShopProvider";
import s from "./ShopNotice.module.css";

/** Bandeau du site : commandes en pause, ou fermeture exceptionnelle dans les 7 jours. Rien le reste du temps. */
export function ShopNotice({ className = "" }: { className?: string }) {
  const { pausedLabel, closedDays } = useShop();
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(serviceDay(new Date())), [closedDays]);
  if (!today) return null;
  const soon = closedDays.filter((d) => d >= today && d <= addDays(today, 7));
  if (!pausedLabel && !soon.length) return null;
  return (
    <div className={`${s.notice} ${className}`} role="status">
      {pausedLabel && (
        <p>
          <strong>Commandes en pause.</strong> Le site reprend les commandes {pausedLabel}.
        </p>
      )}
      {soon.length > 0 && (
        <p>
          <strong>Fermeture exceptionnelle :</strong> {soon.map((d) => (d === today ? "aujourd'hui" : formatDayKey(d))).join(", ")}.
        </p>
      )}
    </div>
  );
}
