// A product page in either language. The route files only pass the slug and language.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getNormTable, getProductPage, type Lang } from "@/lib/directus";
import { T, categoryHref, homeHref, productHref } from "@/lib/i18n";
import { ProductView } from "./ProductView";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export async function productMetadata(slug: string, lang: Lang): Promise<Metadata> {
  const p = await getProductPage(slug, lang);
  if (!p)
    return {
      title: lang === "en" ? "Food not found | kcalifornia" : "Nie znaleziono produktu | kcalifornia",
      robots: { index: false }, // keep "not found" pages out of Google
    };
  const kcal = p.variants.find((v) => v.id === p.defaultVariantId)?.values.energy_kcal;
  const k = kcal !== undefined ? Math.round(kcal) : null;
  const other: Lang = lang === "en" ? "pl" : "en";
  const self = productHref(lang, p.slug);
  return {
    title:
      p.metaTitle ??
      (lang === "en"
        ? `${p.name} calories and nutrition facts | kcalifornia`
        : `${p.name} kcal i wartości odżywcze | kcalifornia`),
    description:
      p.metaDescription ??
      (lang === "en"
        ? `${p.name}: ${k !== null ? `${k} calories per 100 g. ` : ""}Nutrition facts, portions and % of daily norms for men and women.`
        : `${p.name}: ${k !== null ? `${k} kcal w 100 g. ` : ""}Wartości odżywcze, porcje i % normy dla kobiet i mężczyzn.`),
    alternates: {
      canonical: self,
      // hreflang: tells search engines which page is the same food in the other language
      languages: p.otherLangSlug
        ? { [lang]: self, [other]: productHref(other, p.otherLangSlug), "x-default": lang === "en" ? self : productHref("en", p.otherLangSlug) }
        : undefined,
    },
  };
}

export async function ProductPage({ slug, lang }: { slug: string; lang: Lang }) {
  const [p, norms] = await Promise.all([getProductPage(slug, lang), getNormTable()]);
  if (!p) notFound();
  const t = T[lang];
  const other: Lang = lang === "en" ? "pl" : "en";

  return (
    <>
      <SiteHeader lang={lang} otherLangHref={p.otherLangSlug ? productHref(other, p.otherLangSlug) : null} />
      <main className="container page">
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <Link href={homeHref(lang)}>{t.foods}</Link>
          {p.category && (
            <>
              {" › "}
              <Link href={categoryHref(lang, p.category.slug)}>{p.category.name}</Link>
            </>
          )}
          {" › "}
          <span>{p.name}</span>
        </nav>
        <ProductView
          lang={lang}
          name={p.name}
          categoryName={p.category?.name ?? null}
          variants={p.variants}
          defaultVariantId={p.defaultVariantId}
          nutrients={p.nutrients}
          norms={norms}
        />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
