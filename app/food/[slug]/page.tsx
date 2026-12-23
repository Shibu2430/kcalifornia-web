// English product page: /food/<slug>, e.g. /food/tomato
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProductPage } from "@/lib/directus";
import { ProductView } from "@/components/ProductView";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export async function generateMetadata(props: PageProps<"/food/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getProductPage(slug, "en");
  if (!p) return { title: "Food not found | kcalifornia" };
  const kcal = p.variants.find((v) => v.id === p.defaultVariantId)?.values.energy_kcal;
  return {
    title: p.metaTitle ?? `${p.name} calories and nutrition facts | kcalifornia`,
    description:
      p.metaDescription ??
      `${p.name}: ${kcal !== undefined ? `${Math.round(kcal)} calories per 100 g. ` : ""}Nutrition facts, portions and % Daily Value from USDA data.`,
    alternates: {
      canonical: `/food/${p.slug}`,
      languages: p.otherLangSlug ? { en: `/food/${p.slug}`, pl: `/pl/produkt/${p.otherLangSlug}` } : undefined,
    },
  };
}

async function Product(props: PageProps<"/food/[slug]">) {
  const { slug } = await props.params;
  const p = await getProductPage(slug, "en");
  if (!p) notFound();

  return (
    <>
      <SiteHeader otherLangHref={p.otherLangSlug ? `/pl/produkt/${p.otherLangSlug}` : null} />
      <main className="container page">
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <Link href="/">Foods</Link>
          {p.category && (
            <>
              {" › "}
              <Link href="#">{p.category.name}</Link>
            </>
          )}
          {" › "}
          <span>{p.name}</span>
        </nav>
        <ProductView
          name={p.name}
          categoryName={p.category?.name ?? null}
          variants={p.variants}
          defaultVariantId={p.defaultVariantId}
          nutrients={p.nutrients}
          dailyValues={p.dailyValues}
        />
      </main>
      <SiteFooter />
    </>
  );
}

export default function ProductPage(props: PageProps<"/food/[slug]">) {
  return (
    <Suspense fallback={<div className="container page muted">Loading…</div>}>
      <Product {...props} />
    </Suspense>
  );
}
