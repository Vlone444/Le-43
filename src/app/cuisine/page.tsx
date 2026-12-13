import type { Metadata } from "next";
import { KitchenApp } from "@/components/kitchen/KitchenApp";
import { isKitchenAuthed } from "@/lib/kitchen-auth";

export const metadata: Metadata = {
  title: "Cuisine — Le 43",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Écran cuisine : à ouvrir sur la tablette / le PC de la cuisine. */
export default async function KitchenPage() {
  return <KitchenApp initialAuthed={await isKitchenAuthed()} />;
}
