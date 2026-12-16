import type { Metadata, Viewport } from "next";
import "@fontsource/anton/400.css";
import "@fontsource/bowlby-one/400.css";
import "@fontsource/rubik/900.css";
import "@fontsource/yellowtail/400.css";
import "@fontsource-variable/inter";
import "./globals.css";
import "@/components/neon/neon.css";
import { fullAddress, site } from "@/content/site";

const baseUrl =
  process.env.PUBLIC_BASE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null) ||
  (process.env.NODE_ENV === "production" ? site.url : "http://localhost:3000");
/** Version de test : SITE_NOINDEX=1 empêche Google d'indexer le site. */
const noIndex = process.env.SITE_NOINDEX === "1";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Le 43 — Smash burgers, panuozzo & pizzas halal à Jarville-la-Malgrange",
    template: "%s · Le 43 Jarville",
  },
  description:
    "Le 43, fast-food 100 % halal à Jarville-la-Malgrange : smash burgers, panuozzo à la pâte maison, pizzas et desserts. Commandez en ligne et récupérez sur place.",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Le 43",
  },
  robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#08090c",
  width: "device-width",
  initialScale: 1,
};

/** Script exécuté avant l'affichage : palette mémorisée + préchargeur déjà vu. */
const bootScript = `try{var d=document.documentElement;d.dataset.js='1';var q=new URLSearchParams(location.search).get('palette');var p=q||localStorage.getItem('le43-palette-v2');if(q)localStorage.setItem('le43-palette-v2',q);if(p&&p!=='le43')d.dataset.palette=p;if(sessionStorage.getItem('le43-preloaded')||location.pathname!=='/')d.dataset.preloaded='1';}catch(e){}`;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FastFoodRestaurant",
  name: site.name,
  servesCuisine: ["Burgers", "Pizza", "Halal"],
  address: {
    "@type": "PostalAddress",
    streetAddress: site.address.street,
    postalCode: site.address.zip,
    addressLocality: site.address.city,
    addressCountry: "FR",
  },
  geo: { "@type": "GeoCoordinates", latitude: site.address.lat, longitude: site.address.lng },
  telephone: site.phone || undefined,
  url: baseUrl,
  logo: `${baseUrl}${site.media.badge}`,
  image: `${baseUrl}/opengraph-image.jpg`,
  hasMenu: `${baseUrl}/commander`,
  acceptsReservations: false,
  description: `Fast-food halal — ${fullAddress}`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
