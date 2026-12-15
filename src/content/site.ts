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
  email: "" as string, // À COMPLÉTER : e-mail de contact (affiché sur /contact et dans les pages légales)

  /** Mentions légales — À COMPLÉTER avec le gérant (rien n'est inventé ici). */
  legal: {
    form: "" as string, // ex. "SAS au capital de 1 000 €"
    siret: "" as string,
    director: "" as string, // directeur de la publication (souvent le gérant)
    pickupGraceMinutes: 30, // délai de retrait garanti après l'heure prévue (CGV) — À CONFIRMER
    host: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — vercel.com",
  },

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
    address: "3 Rue de la République, 54140 Jarville-la-Malgrange",
    details: "Stationnement gratuit à moins de 2 minutes à pied du restaurant.",
    walk: "2 min à pied",
  },

  google: {
    // Note et nombre d'avis RÉELS de la fiche Google. Laisser `null` tant que ce n'est pas vérifié :
    // le site affiche alors simplement un lien vers les avis, sans chiffre.
    rating: null as number | null,
    count: null as number | null,
    // Lien vers la fiche (remplacer par le lien « Partager » de la fiche Google Maps)
    url: "https://www.google.com/maps/search/?api=1&query=Le+43+12+bis+rue+de+la+R%C3%A9publique+54140+Jarville-la-Malgrange",
  },

  delivery: {
    uberEats: "https://www.ubereats.com/fr/store/le-43/MdrHzcK_U6eEIXlQDT_CBw",
    deliveroo: "https://deliveroo.fr/fr/menu/nancy/jarville-la-malgrange/le-43-12-bis-rue-de-la-republique",
  },

  socials: {
    instagram: "" as string, // À COMPLÉTER
    tiktok: "" as string, // À COMPLÉTER
    snapchat: "" as string, // À COMPLÉTER
  },

  /**
   * Médias de la DA (fichiers dans /public). Les photos du hero viennent du visuel de
   * référence ; à remplacer par les vraies photos du 43 (même nom, fond transparent).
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
    /** Hero : produits détourés (fond transparent) posés autour des mots */
    heroPizza: "/media/hero-pizza.webp",
    heroBurger: "/media/hero-burger.webp",
    /**
     * Vidéo insérée au milieu du texte « Notre histoire » : reel Instagram de MYRA (@mysiam_),
     * affiché avec le lecteur officiel d'Instagram. Pour une vidéo hébergée sur le site à la
     * place, vider `instagram` et renseigner `src` (MP4 dans public/media/, format vertical).
     */
    /** Photo de la devanture (section « Le 43, c'est ici ») */
    storefront: "/media/devanture.webp",
    storyVideo: {
      instagram: "https://www.instagram.com/reel/DfpstbHoUiv/",
      src: "/media/histoire-myra.mp4",
      poster: "/media/histoire-myra-poster.webp",
      credit: "MYRA (@mysiam_)",
    } as { instagram: string; src: string; poster: string; credit: string },
    heroPanuozzo: "/media/hero-panuozzo.webp",
  },

  ordering: {
    /** Temps de préparation annoncé (minutes) */
    prepMinutes: 20,
    /** Pas des créneaux de retrait (minutes) */
    slotStep: 15,
    /** Nombre d'heures de créneaux proposées (à partir du premier créneau ouvert) */
    maxHoursAhead: 4,
    /** Ne proposer que des créneaux pendant les horaires d'ouverture (et « dès que possible » seulement quand c'est ouvert) */
    enforceHours: true,
  },
} as const;

export const fullAddress = `${site.address.street}, ${site.address.zip} ${site.address.city}`;

export const mapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `Le 43, ${fullAddress}`,
)}`;

export const wazeUrl = `https://waze.com/ul?ll=${site.address.lat}%2C${site.address.lng}&navigate=yes`;

export const mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
  `Le 43, ${fullAddress}`,
)}&z=18&output=embed`;

/** Itinéraire Google Maps vers le parking */
export const parkingDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  site.parking.address,
)}`;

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
