// A category ("district") page in either language: every food in it.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getFoodList, type Lang } from "@/lib/directus";
import { T, categoryHref, districtStyle, homeHref } from "@/lib/i18n";
import { FoodCard } from "./FoodCard";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

const other = (lang: Lang): Lang => (lang === "en" ? "pl" : "en");

export async function categoryMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const t = T[lang];
  const c = (await getCategories(lang)).find((x) => x.slug === slug);
  if (!c)
    return {
      title: lang === "en" ? "Category not found | kcalifornia" : "Nie znaleziono kategorii | kcalifornia",
      robots: { index: false },
    };
  const self = categoryHref(lang, c.slug);
  return {
    title: t.categoryTitle(c.name),
    description: t.categoryDescription(c.name, t.foodsCount(c.count)),
    alternates: {
      canonical: self,
      languages: c.otherSlug
        ? {
            [lang]: self,
            [other(lang)]: categoryHref(other(lang), c.otherSlug),
            "x-default": lang === "en" ? self : categoryHref("en", c.otherSlug),
          }
        : undefined,
    },
  };
}

export async function CategoryPage({ slug, lang }: { slug: string; lang: Lang }) {
  const t = T[lang];
  const [categories, foods] = await Promise.all([getCategories(lang), getFoodList(lang)]);
  const c = categories.find((x) => x.slug === slug);
  if (!c) notFound();
  const list = foods.filter((f) => f.categoryId === c.id);
  const d = districtStyle(c.enSlug);

  return (
    <>
      <SiteHeader lang={lang} otherLangHref={c.otherSlug ? categoryHref(other(lang), c.otherSlug) : null} />
      <main className="container page">
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <Link href={homeHref(lang)}>{t.foods}</Link>
          {" › "}
          <span>{c.name}</span>
        </nav>
        <header className="category-head">
          <span className="district-mark big" style={{ background: d.color, borderRadius: d.radius }} aria-hidden="true" />
          <div>
            <h1>{c.name}</h1>
            <p className="muted">{t.foodsCount(list.length)}</p>
          </div>
        </header>
        {list.length > 0 ? (
          <div className="food-grid wide">
            {list.map((f) => (
              <FoodCard key={f.slug} lang={lang} food={f} enSlug={c.enSlug} />
            ))}
          </div>
        ) : (
          <p className="muted">{t.noProductData}</p>
        )}
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
