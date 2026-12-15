import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NeonTrail } from "@/components/neon/NeonTrail";
import { MenuBrowser } from "@/components/order/MenuBrowser";
import { categories, categoriesById, type CategoryId } from "@/content/menu";
import s from "../page.module.css";

type Props = { params: Promise<{ categorie: string }> };

/** Une page par catégorie : /commander/smash-burgers, /commander/pizzas… */
export const dynamicParams = false;

export function generateStaticParams() {
  return categories.map((c) => ({ categorie: c.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categorie } = await params;
  const c = categoriesById.get(categorie as CategoryId);
  if (!c) return {};
  return {
    title: `${c.name} — la carte`,
    description: `${c.name} du 43 à Jarville-la-Malgrange, 100 % halal. ${c.tagline} Commandez en ligne et récupérez au comptoir.`,
  };
}

export default async function CategoryPage({ params }: Props) {
  const { categorie } = await params;
  const c = categoriesById.get(categorie as CategoryId);
  if (!c) notFound();

  return (
    <div className={s.page}>
      <NeonTrail headRatio={0.7} />
      <header className={`container ${s.head} ${s.headCat}`} data-trail="right" data-trail-offset="60">
        <Link href="/commander" className={s.crumb}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          La carte
        </Link>
        <h1 className={`${s.title} ${s.titleCat}`}>{c.name}</h1>
        <p className={s.tagline}>{c.tagline}</p>
      </header>
      <Suspense>
        <MenuBrowser categoryId={c.id} />
      </Suspense>
      <div data-trail="center" aria-hidden="true" style={{ height: 80 }} />
    </div>
  );
}
