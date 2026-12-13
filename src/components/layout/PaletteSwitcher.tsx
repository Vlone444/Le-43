"use client";

import { useEffect, useState } from "react";
import s from "./Footer.module.css";

const PALETTES = [
  { id: "braise", label: "Braise", colors: ["#ff4b1f", "#ffc61a"] },
  { id: "electrique", label: "Électrique", colors: ["#1fb6ff", "#ff3b3b"] },
  { id: "nuit-doree", label: "Nuit dorée", colors: ["#2d8cff", "#ffcc33"] },
];

/** Sélecteur de palette néon — outil de validation de la DA (à retirer une fois la DA figée). */
export function PaletteSwitcher() {
  const [current, setCurrent] = useState("braise");

  useEffect(() => {
    setCurrent(document.documentElement.dataset.palette || "braise");
  }, []);

  const choose = (id: string) => {
    setCurrent(id);
    if (id === "braise") delete document.documentElement.dataset.palette;
    else document.documentElement.dataset.palette = id;
    try {
      localStorage.setItem("le43-palette", id);
    } catch {}
  };

  return (
    <div className={s.palette} role="group" aria-label="Palette néon (aperçu DA)">
      <span>Palette néon</span>
      {PALETTES.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => choose(p.id)}
          aria-pressed={current === p.id}
          title={p.label}
          className={current === p.id ? s.paletteOn : ""}
          style={{ background: `linear-gradient(135deg, ${p.colors[0]} 50%, ${p.colors[1]} 50%)` }}
        >
          <span className="sr-only">{p.label}</span>
        </button>
      ))}
    </div>
  );
}
