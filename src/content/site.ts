/**
 * Infos générales du 43.
 * ⚠️ Tout ce qui est marqué « À CONFIRMER » doit être validé avec le patron
 *    avant la mise en ligne (horaires, téléphone, parking, note Google…).
 */

export const site = {
  name: "Le 43",
  legalName: "Le 43", // À CONFIRMER : raison sociale exacte (mentions légales)
  baseline: "Smash burgers · Panuozzo · Pizzas",
  halal: true,

  address: {
    street: "12 bis rue de la République",
    zip: "54140",
    city: "Jarville-la-Malgrange",
    // Coordonnées approximatives (centre de la rue) — À AFFINER avec le point exact.
    lat: 48.6697,
    lng: 6.2026,
  },

  phone: "" as string, // À COMPLÉTER, ex. "03 83 00 00 00"

  /**
   * Horaires — À CONFIRMER. Seule info publique trouvée : « ouvre à 19h ».
   * day : 0 = dimanche … 6 = samedi. Plusieurs créneaux possibles par jour.
   */
  hours: [
    { day: 1, slots: [["19:00", "23:00"]] },
    { day: 2, slots: [["19:00", "23:00"]] },
    { day: 3, slots: [["19:00", "23:00"]] },
    { day: 4, slots: [["19:00", "23:00"]] },
    { day: 5, slots: [["19:00", "23:30"]] },
    { day: 6, slots: [["19:00", "23:30"]] },
    { day: 0, slots: [["19:00", "23:00"]] },
  ] as { day: number; slots: [string, string][] }[],

  /** Parking — À CONFIRMER : nom exact, distance, gratuit ou non. */
  parking: {
    title: "Parking à deux pas",
    details: "Stationnement gratuit à moins de 2 minutes à pied du restaurant.",
    walk: "2 min à pied",
  },

  google: {
    rating: 4.8, // À CONFIRMER : note réelle affichée sur la fiche Google
    count: 110,
    // Lien vers la fiche (remplacer par le lien « Partager » de la fiche Google Maps)
    url: "https://www.google.com/maps/search/?api=1&query=Le+43+12+bis+rue+de+la+R%C3%A9publique+54140+Jarville-la-Malgrange",
  },

  delivery: {
    uberEats: "https://www.ubereats.com/fr/store/le-43/2ek8Y1BTTtiYFfupq_xKSg",
    deliveroo: "https://deliveroo.fr/fr/menu/nancy/jarville-la-malgrange/le-43-12-bis-rue-de-la-republique",
  },

  socials: {
    instagram: "" as string, // À COMPLÉTER
    tiktok: "" as string, // À COMPLÉTER
    snapchat: "" as string, // À COMPLÉTER
  },

  /**
   * Médias de la DA (fichiers dans /public). Les visuels officiels du 43 sont en place ;
   * heroBurger reste à null tant que la vraie photo du burger détouré n'est pas fournie.
   */
  media: {
    /** Logo « 43 + couronne néon » (fond transparent) */
    logo: "/brand/logo-43-sm.webp",
    logoLarge: "/brand/logo-43.webp",
    /** Logo rond « Le 43 · Smash burger · Pizza · Sandwich · Authentique » */
    badge: "/brand/badge-43.webp",
    /** Vidéo de préchargement (la couronne tombe sur le 43 et s'allume) */
    preloadVideo: { webm: "/media/preload-43.webm", mp4: "/media/preload-43.mp4" } as { webm: string; mp4: string } | null,
    /** Fond du footer : dégradé bleu profond → flammes */
    footerBg: "/brand/footer-flammes.webp",
    heroBurger: null as string | null, // ex. "/media/hero-burger.webp" (burger détouré, fond transparent)
    /** Photo des steaks sur la plaque (section « Le smash en 4 temps ») */
    smashPhoto: null as string | null, // ex. "/media/smash-plaque.webp"
    /** Photo d'ambiance de l'appel final (« Une petite faim ? ») */
    ctaPhoto: null as string | null, // ex. "/media/cta-table.webp"
  },

  ordering: {
    /** Temps de préparation annoncé (minutes) */
    prepMinutes: 20,
    /** Pas des créneaux de retrait (minutes) */
    slotStep: 15,
    /** Combien d'heures à l'avance on peut commander */
    maxHoursAhead: 4,
    /** Bloquer les commandes hors horaires d'ouverture (désactivé pendant la phase de test) */
    enforceHours: false,
  },
} as const;

export const fullAddress = `${site.address.street}, ${site.address.zip} ${site.address.city}`;

export const mapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `Le 43, ${fullAddress}`,
)}`;

export const wazeUrl = `https://waze.com/ul?ll=${site.address.lat}%2C${site.address.lng}&navigate=yes`;

export const mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
  `Le 43, ${fullAddress}`,
)}&z=16&output=embed`;

const DAY_LABELS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

/** Horaires regroupés pour l'affichage (lundi → dimanche). */
export function hoursForDisplay() {
  const order = [1, 2, 3, 4, 5, 6, 0];
  return order.map((d) => {
    const entry = site.hours.find((h) => h.day === d);
    return {
      day: DAY_LABELS[d],
      label: entry && entry.slots.length ? entry.slots.map(([a, b]) => `${a.replace(":", "h")} – ${b.replace(":", "h")}`).join(" · ") : "Fermé",
    };
  });
}
