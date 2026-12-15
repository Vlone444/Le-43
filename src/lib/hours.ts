/**
 * Horaires & créneaux de retrait, calculés dans le fuseau Europe/Paris
 * (le serveur peut tourner en UTC, on ne dépend jamais de son fuseau).
 */
import { site } from "@/content/site";

const TZ = "Europe/Paris";
const WEEKDAYS: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const labelFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
const dateKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

function parisParts(d: Date) {
  const p = Object.fromEntries(partsFmt.formatToParts(d).map((x) => [x.type, x.value]));
  const hour = Number(p.hour) % 24;
  return { weekday: WEEKDAYS[p.weekday as string], minutes: hour * 60 + Number(p.minute) };
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Le restaurant est-il ouvert à cet instant ? (gère les créneaux qui passent minuit) */
export function isOpenAt(d: Date) {
  const { weekday, minutes } = parisParts(d);
  const today = site.hours.find((h) => h.day === weekday);
  const yesterday = site.hours.find((h) => h.day === (weekday + 6) % 7);
  for (const [a, b] of today?.slots ?? []) {
    const s = toMin(a);
    const e = toMin(b);
    if (e > s ? minutes >= s && minutes <= e : minutes >= s) return true;
  }
  for (const [a, b] of yesterday?.slots ?? []) {
    const s = toMin(a);
    const e = toMin(b);
    if (e < s && minutes <= e) return true;
  }
  return false;
}

export function formatTime(d: Date | string) {
  return labelFmt.format(typeof d === "string" ? new Date(d) : d).replace(":", "h");
}

export function formatDay(d: Date | string) {
  return dayFmt.format(typeof d === "string" ? new Date(d) : d);
}

/** Clé de journée (heure de Paris), ex. "2026-12-13" */
export function parisDateKey(d: Date) {
  return dateKeyFmt.format(d);
}

export function earliestPickup(now = new Date()) {
  return new Date(now.getTime() + site.ordering.prepMinutes * 60_000);
}

/** Horizon maximal pour une commande programmée (couvre « fermé maintenant → ce soir / demain soir »). */
export const MAX_AHEAD_MS = 48 * 3_600_000; // lundi (fermé) → mardi midi

/**
 * Créneaux de retrait proposés au client : uniquement pendant les horaires
 * d'ouverture. Si le restaurant est fermé, on propose les créneaux de la
 * prochaine ouverture (ce soir ou demain), puis on s'arrête après
 * `maxHoursAhead` heures de créneaux.
 */
export function pickupSlots(now = new Date()) {
  const step = site.ordering.slotStep * 60_000;
  const start = Math.ceil(earliestPickup(now).getTime() / step) * step;
  const hardEnd = now.getTime() + MAX_AHEAD_MS;
  // Un créneau de nuit (00h–04h) est rattaché au service de la veille au soir : « 00h30 (nuit) ».
  const NIGHT = 4 * 3_600_000;
  const key = (d: Date) => parisDateKey(d);
  // Créneaux de jour : comparés au jour calendaire ; créneaux de nuit : au service en cours
  const nowNight = new Date(now.getTime() - (parisParts(now).minutes < 4 * 60 ? NIGHT : 0));
  const ref = { day: [key(now), key(new Date(now.getTime() + 86_400_000))], night: [key(nowNight), key(new Date(nowNight.getTime() + 86_400_000))] };
  const slots: { value: string; label: string }[] = [];
  let first = 0;
  for (let t = start; t <= hardEnd; t += step) {
    const d = new Date(t);
    if (site.ordering.enforceHours && !isOpenAt(d)) continue;
    if (!first) first = t;
    if (t > first + site.ordering.maxHoursAhead * 3_600_000) break;
    const isNight = parisParts(d).minutes < 4 * 60;
    const service = isNight ? new Date(t - NIGHT) : d;
    const [today, tomorrow] = isNight ? ref.night : ref.day;
    const k = key(service);
    const prefix = k === today ? "" : k === tomorrow ? "Demain " : `${formatDay(service)} · `;
    const night = isNight ? " (nuit)" : "";
    slots.push({ value: d.toISOString(), label: prefix + formatTime(d) + night });
  }
  return slots;
}

/** « Dès que possible » n'est proposé que si le restaurant est ouvert maintenant ET à l'heure de retrait. */
export function canOrderNow(now = new Date()) {
  if (!site.ordering.enforceHours) return true;
  return isOpenAt(now) && isOpenAt(earliestPickup(now));
}

const hLabel = (hhmm: string) => {
  const [h, m] = hhmm.split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
};

/** Statut affiché dans l'en-tête : « Ouvert · jusqu'à 23h » / « Fermé · ouvre à 19h ». */
export function openStatus(now = new Date()) {
  const { weekday, minutes } = parisParts(now);
  const day = (d: number) => site.hours.find((h) => h.day === d)?.slots ?? [];
  // Ouvert : on cherche l'heure de fermeture du créneau en cours
  for (const [a, b] of day(weekday)) {
    const s = toMin(a);
    const e = toMin(b);
    if (e > s ? minutes >= s && minutes <= e : minutes >= s) return { open: true, label: `Ouvert · jusqu'à ${hLabel(b)}` };
  }
  for (const [a, b] of day((weekday + 6) % 7)) {
    if (toMin(b) < toMin(a) && minutes <= toMin(b)) return { open: true, label: `Ouvert · jusqu'à ${hLabel(b)}` };
  }
  // Fermé : prochaine ouverture
  const later = day(weekday).find(([a]) => toMin(a) > minutes);
  if (later) return { open: false, label: `Fermé · ouvre à ${hLabel(later[0])}` };
  for (let i = 1; i <= 7; i++) {
    const next = day((weekday + i) % 7)[0];
    if (next) return { open: false, label: `Fermé · ouvre ${i === 1 ? "demain" : "bientôt"} à ${hLabel(next[0])}` };
  }
  return { open: false, label: "Fermé" };
}
