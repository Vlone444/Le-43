import type { Metadata, Viewport } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PinPad } from "@/components/dashboard/PinPad";
import s from "@/components/dashboard/dashboard.module.css";
import { isKitchenAuthed } from "@/lib/kitchen-auth";

export const metadata: Metadata = {
  title: { absolute: "Dashboard — Le 43" },
  robots: { index: false, follow: false },
  // Installable sur l'écran d'accueil : obligatoire sur iPhone pour recevoir les notifications
  manifest: "/dashboard.webmanifest",
  appleWebApp: { capable: true, title: "Le 43" },
};
/** Barre du téléphone : noire sur le code d'accès, claire une fois entré */
export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await isKitchenAuthed()) ? "#f6f6f7" : "#131315", viewportFit: "cover" };
}
export const dynamic = "force-dynamic";

/**
 * Tableau de bord du restaurant : commandes, réglages et diagnostic dans la même interface, derrière le même code.
 * Chaque page vérifie aussi la session elle-même : le layout ne protège pas ses pages à lui seul.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <div className={s.app}>{(await isKitchenAuthed()) ? <DashboardShell>{children}</DashboardShell> : <PinPad />}</div>;
}
