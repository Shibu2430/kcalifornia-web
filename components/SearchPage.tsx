// Simple search over food names and synonyms, in either language.
// Words like "calories" or "kcal" are ignored, so "tomato calories" finds tomato.
import Link from "next/link";
import { getCategories, getFoodList, type FoodListItem, type Lang } from "@/lib/directus";
import { T, homeHref, searchHref } from "@/lib/i18n";
import { FoodCard } from "./FoodCard";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

const IGNORE = new Set([
  "calories", "calorie", "kcal", "cal", "nutrition", "facts", "in", "of", "how", "many",
  "kalorie", "kalorii", "ile", "ma", "w", "wartosci", "odzywcze",
]);

// lower case, no Polish accents, only letters and digits
const norm = (s: string) =>
  s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

function search(foods: FoodListItem[], q: string): FoodListItem[] {
  const words = norm(q).split(" ").filter((w) => w && !IGNORE.has(w));
  if (!words.length) return [];
  const scored = foods
    .map((f) => {
      const names = [f.name, ...f.synonyms].map(norm);
      const all = words.every((w) => names.some((n) => n.includes(w)));
      if (!all) return null;
      // exact name first, then names starting with the query, then the rest
      const joined = words.join(" ");
      const score = names.some((n) => n === joined) ? 0 : names.some((n) => n.startsWith(joined)) ? 1 : 2;
      return { f, score };
    })
    .filter((x): x is { f: FoodListItem; score: number } => x !== null);
  return scored.sort((a, b) => a.score - b.score || a.f.priority - b.f.priority).map((x) => x.f);
}

export async function SearchPage({ lang, q }: { lang: Lang; q: string }) {
  const t = T[lang];
  const [foods, categories] = await Promise.all([getFoodList(lang), getCategories(lang)]);
  const enSlugOf = (id: string | null) => categories.find((c) => c.id === id)?.enSlug ?? null;
  const query = q.trim().slice(0, 100);
  const results = query ? search(foods, query) : [];

  return (
    <>
      <SiteHeader lang={lang} otherLangHref={searchHref(lang === "en" ? "pl" : "en")} />
      <main className="container page">
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <Link href={homeHref(lang)}>{t.foods}</Link>
        </nav>
        <h1 className="page-title">{query ? t.searchHeading(query) : t.searchLabel}</h1>
        {query && results.length > 0 && (
          <>
            <p className="muted">{t.resultsCount(results.length)}</p>
            <div className="food-grid wide">
              {results.map((f) => <FoodCard key={f.slug} lang={lang} food={f} enSlug={enSlugOf(f.categoryId)} />)}
            </div>
          </>
        )}
        {(!query || results.length === 0) && (
          <>
            <p className="muted">{query ? t.searchEmpty(query) : t.searchPrompt}</p>
            <p className="muted small">{t.searchTry}</p>
            <div className="food-grid wide">
              {foods.slice(0, 4).map((f) => <FoodCard key={f.slug} lang={lang} food={f} enSlug={enSlugOf(f.categoryId)} />)}
            </div>
          </>
        )}
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
