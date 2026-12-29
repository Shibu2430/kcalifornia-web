// Reads content from Directus with the read-only website token.
// Runs on the server only: the token never reaches the browser.
import "server-only";
import { cacheLife } from "next/cache";
import { buildNormValues, type AgeGroup, type GuidelineSet, type NormRow, type NormTable } from "./norms";

export type Lang = "en" | "pl";

// Which market each language belongs to (portions)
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
  const [variants, values, nutrients] = await Promise.all([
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
  };
}

// ---------------------------------------------------------------------
// Nutrient norms for people (PL, EU, UK, US), one table for all pages.
// Until Greg approves them the norms are "needs_review"; drafts mode
// shows them, the live site only shows approved ones.
// ---------------------------------------------------------------------
export async function getNormTable(): Promise<NormTable> {
  "use cache";
  cacheLife("minutes");

  const [sets, groups, rows] = await Promise.all([
    directus<(GuidelineSet & { year: number | null })[]>("/items/guideline_sets", {
      "filter[is_active][_eq]": "true",
      sort: "sort_order",
      limit: "-1",
      fields: "code,name_en,name_pl,publisher,document_title,year,url",
    }),
    directus<{ code: string; label_en: string; label_pl: string; age_from: string; age_to: string | null; is_default: boolean }[]>(
      "/items/site_age_groups",
      { sort: "sort_order", limit: "-1", fields: "code,label_en,label_pl,age_from,age_to,is_default" },
    ),
    directus<{
      sex: "male" | "female"; age_from: string; age_to: string | null; kind: NormRow["kind"];
      amount: string; basis: NormRow["basis"];
      guideline_set_id: { code: string }; nutrient_id: { code: string };
    }[]>("/items/norm_values", {
      ...(INCLUDE_DRAFTS ? {} : { "filter[status][_eq]": "approved" }),
      limit: "-1",
      fields: "sex,age_from,age_to,kind,amount,basis,guideline_set_id.code,nutrient_id.code",
    }),
  ]);

  const ageGroups: AgeGroup[] = groups.map((g) => ({
    ...g,
    age_from: Number(g.age_from),
    age_to: g.age_to === null ? null : Number(g.age_to),
  }));
  const normRows: NormRow[] = rows.map((r) => ({
    set: r.guideline_set_id.code,
    nutrient: r.nutrient_id.code,
    sex: r.sex,
    age_from: Number(r.age_from),
    age_to: r.age_to === null ? null : Number(r.age_to),
    kind: r.kind,
    amount: Number(r.amount),
    basis: r.basis,
  }));
  return { sets, groups: ageGroups, values: buildNormValues(normRows, ageGroups) };
}

// ---------------------------------------------------------------------
// Lists for the home page, category pages and search: every food with
// its name, slug, category, calories (default variant) and synonyms.
// One cached list for the whole site; fine for a few thousand foods.
// ---------------------------------------------------------------------
export type FoodListItem = {
  name: string;
  slug: string;
  categoryId: string | null;
  kcal: number | null;          // per 100 g, default variant
  priority: number;             // lower = more searched (seo_priority)
  synonyms: string[];
};

export type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  otherSlug: string | null;     // the same category in the other language
  enSlug: string | null;        // used to pick the category's colour
  count: number;
};

export async function getFoodList(lang: Lang): Promise<FoodListItem[]> {
  "use cache";
  cacheLife("minutes");

  type P = {
    id: string; seo_priority: number | null; default_variant_id: string | null;
    category_id: string | null;
    translations: { lang: string; name: string; slug: string; status: string }[];
  };
  const [products, kcal, synonyms] = await Promise.all([
    directus<P[]>("/items/products", {
      ...published("status"),
      limit: "-1",
      fields: "id,seo_priority,default_variant_id,category_id,translations.lang,translations.name,translations.slug,translations.status",
    }),
    directus<{ variant_id: string; amount: string }[]>("/items/nutrient_values", {
      "filter[nutrient_id][code][_eq]": "energy_kcal",
      ...published("status"),
      limit: "-1",
      fields: "variant_id,amount",
    }),
    directus<{ product_id: string; term: string }[]>("/items/synonyms", {
      "filter[lang][_eq]": lang,
      limit: "-1",
      fields: "product_id,term",
    }),
  ]);
  const kcalByVariant = new Map(kcal.map((k) => [k.variant_id, Number(k.amount)]));
  const out: FoodListItem[] = [];
  for (const p of products) {
    const t = p.translations.find((x) => x.lang === lang && (INCLUDE_DRAFTS || x.status === "published"));
    if (!t) continue;
    out.push({
      name: t.name,
      slug: t.slug,
      categoryId: p.category_id,
      kcal: p.default_variant_id ? kcalByVariant.get(p.default_variant_id) ?? null : null,
      priority: p.seo_priority ?? 0,
      synonyms: synonyms.filter((s) => s.product_id === p.id).map((s) => s.term),
    });
  }
  return out.sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name, lang));
}

export async function getCategories(lang: Lang): Promise<CategoryItem[]> {
  "use cache";
  cacheLife("minutes");

  const other: Lang = lang === "en" ? "pl" : "en";
  const [cats, foods] = await Promise.all([
    directus<{ id: string; sort_order: number; translations: { lang: string; name: string; slug: string }[] }[]>(
      "/items/categories",
      {
        ...published("status"),
        sort: "sort_order",
        limit: "-1",
        fields: "id,sort_order,translations.lang,translations.name,translations.slug",
      },
    ),
    getFoodList(lang),
  ]);
  return cats
    .map((c): CategoryItem | null => {
      const t = pick(c.translations, lang);
      if (!t) return null;
      return {
        id: c.id,
        name: t.name as string,
        slug: t.slug as string,
        otherSlug: (pick(c.translations, other)?.slug as string) ?? null,
        enSlug: (pick(c.translations, "en")?.slug as string) ?? null,
        count: foods.filter((f) => f.categoryId === c.id).length,
      };
    })
    .filter((c): c is CategoryItem => c !== null);
}
