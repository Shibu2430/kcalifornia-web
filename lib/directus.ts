// Reads content from Directus with the read-only website token.
// Runs on the server only: the token never reaches the browser.
import "server-only";
import { cacheLife } from "next/cache";

export type Lang = "en" | "pl";

// Which market each language belongs to (portions, Daily Values)
const MARKET: Record<Lang, string> = { en: "US", pl: "PL" };

// While building the site, the content is still in "draft".
// Set KCAL_INCLUDE_DRAFTS=true in .env.local to show drafts.
// On the live site leave it out: then only "published" content shows.
const INCLUDE_DRAFTS = process.env.KCAL_INCLUDE_DRAFTS === "true";

async function directus<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(path, process.env.DIRECTUS_URL);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.DIRECTUS_TOKEN}` },
  });
  if (!res.ok) {
    throw new Error(`Directus ${res.status} on ${path}: ${await res.text()}`);
  }
  const json = (await res.json()) as { data: T };
  return json.data;
}

const published = (field: string) =>
  INCLUDE_DRAFTS ? {} : { [`filter[${field}][_eq]`]: "published" };

// ---------------------------------------------------------------------
// Shapes the page works with
// ---------------------------------------------------------------------
export type Nutrient = {
  code: string;
  name_en: string;
  name_pl: string;
  unit: "kcal" | "kj" | "g" | "mg" | "ug";
  nutrient_group: string;
  sort_order: number;
};

export type Portion = { label: string; grams: number };

export type VariantData = {
  id: string;
  label: string;
  values: Record<string, number>; // nutrient code -> amount per 100 g
  typicalPortion: Portion | null;
};

export type ProductPageData = {
  name: string;
  slug: string;
  intro: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  category: { name: string; slug: string } | null;
  otherLangSlug: string | null;
  defaultVariantId: string | null;
  variants: VariantData[];
  nutrients: Nutrient[];
  dailyValues: Record<string, number>; // nutrient code -> amount
};

type Translation = { lang: string; [k: string]: unknown };
const pick = <T extends Translation>(list: T[] | undefined, lang: string) =>
  list?.find((t) => t.lang === lang);

// ---------------------------------------------------------------------
// One product page: product, variants, values, portions, Daily Values
// Cached for a minute, so edits in Directus show up quickly.
// ---------------------------------------------------------------------
export async function getProductPage(slug: string, lang: Lang): Promise<ProductPageData | null> {
  "use cache";
  cacheLife("minutes");

  const other: Lang = lang === "en" ? "pl" : "en";
  const market = MARKET[lang];

  type PT = {
    name: string; slug: string; intro: string | null;
    meta_title: string | null; meta_description: string | null;
    product_id: {
      id: string; status: string; default_variant_id: string | null;
      translations: { lang: string; slug: string }[];
      category_id: { translations: { lang: string; name: string; slug: string }[] } | null;
    };
  };
  const found = await directus<PT[]>("/items/product_translations", {
    "filter[lang][_eq]": lang,
    "filter[slug][_eq]": slug,
    ...published("status"),
    ...(INCLUDE_DRAFTS ? {} : { "filter[product_id][status][_eq]": "published" }),
    limit: "1",
    fields: [
      "name", "slug", "intro", "meta_title", "meta_description",
      "product_id.id", "product_id.status", "product_id.default_variant_id",
      "product_id.translations.lang", "product_id.translations.slug",
      "product_id.category_id.translations.lang",
      "product_id.category_id.translations.name",
      "product_id.category_id.translations.slug",
    ].join(","),
  });
  const pt = found[0];
  if (!pt) return null;
  const product = pt.product_id;

  type V = {
    id: string;
    translations: { lang: string; label: string }[];
    portions: {
      gram_weight: string; is_typical: boolean; status: string;
      market_id: { code: string } | null;
      translations: { lang: string; label: string }[];
    }[];
  };
  const [variants, values, nutrients, dvs] = await Promise.all([
    directus<V[]>("/items/variants", {
      "filter[product_id][_eq]": product.id,
      ...published("status"),
      sort: "sort_order",
      limit: "-1",
      fields: [
        "id", "translations.lang", "translations.label",
        "portions.gram_weight", "portions.is_typical", "portions.status",
        "portions.market_id.code", "portions.translations.lang", "portions.translations.label",
      ].join(","),
    }),
    directus<{ variant_id: string; amount: string; nutrient_id: { code: string } }[]>(
      "/items/nutrient_values",
      {
        "filter[variant_id][product_id][_eq]": product.id,
        ...published("status"),
        limit: "-1",
        fields: "variant_id,amount,nutrient_id.code",
      },
    ),
    directus<Nutrient[]>("/items/nutrients", {
      "filter[is_shown][_eq]": "true",
      sort: "sort_order",
      limit: "-1",
      fields: "code,name_en,name_pl,unit,nutrient_group,sort_order",
    }),
    directus<{ amount: string; nutrient_id: { code: string } }[]>("/items/reference_intakes", {
      "filter[market_id][code][_eq]": market,
      "filter[kind][_in]": lang === "en" ? "daily_value" : "reference_intake",
      limit: "-1",
      fields: "amount,nutrient_id.code",
    }),
  ]);

  const variantData: VariantData[] = variants.map((v) => {
    const vals: Record<string, number> = {};
    for (const row of values) {
      if (row.variant_id === v.id) vals[row.nutrient_id.code] = Number(row.amount);
    }
    const typical = v.portions.find(
      (p) =>
        p.is_typical &&
        (INCLUDE_DRAFTS || p.status === "published") &&
        (p.market_id === null || p.market_id.code === market),
    );
    const typicalLabel = typical && pick(typical.translations, lang)?.label;
    return {
      id: v.id,
      label: (pick(v.translations, lang)?.label as string) ?? "",
      values: vals,
      typicalPortion:
        typical && typicalLabel ? { label: typicalLabel, grams: Number(typical.gram_weight) } : null,
    };
  });

  const cat = product.category_id && pick(product.category_id.translations, lang);

  return {
    name: pt.name,
    slug: pt.slug,
    intro: pt.intro,
    metaTitle: pt.meta_title,
    metaDescription: pt.meta_description,
    category: cat ? { name: cat.name, slug: cat.slug } : null,
    otherLangSlug: pick(product.translations, other)?.slug ?? null,
    defaultVariantId: product.default_variant_id,
    variants: variantData,
    nutrients,
    dailyValues: Object.fromEntries(dvs.map((d) => [d.nutrient_id.code, Number(d.amount)])),
  };
}
