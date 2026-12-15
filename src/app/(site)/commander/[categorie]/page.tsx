import { notFound, redirect } from "next/navigation";
import { categoriesById, categoryHref, type CategoryId } from "@/content/menu";

/** Anciennes pages par catégorie (/commander/pizzas…) : toute la carte est maintenant sur /commander. */
export default async function OldCategoryPage({ params }: { params: Promise<{ categorie: string }> }) {
  const { categorie } = await params;
  const c = categoriesById.get(categorie as CategoryId);
  if (!c) notFound();
  redirect(categoryHref(c.id));
}
