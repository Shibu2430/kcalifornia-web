// One food in a list: coloured mark, name, calories per 100 g.
import Link from "next/link";
import type { Lang, FoodListItem } from "@/lib/directus";
import { formatAmount } from "@/lib/format";
import { LOCALE, T, districtStyle, productHref } from "@/lib/i18n";

export function FoodCard({ lang, food, enSlug }: { lang: Lang; food: FoodListItem; enSlug: string | null }) {
  const t = T[lang];
  const d = districtStyle(enSlug);
  return (
    <Link href={productHref(lang, food.slug)} className="food-card">
      <span className="food-mark" style={{ background: d.color, borderRadius: d.radius }} aria-hidden="true" />
      <span className="food-name">{food.name}</span>
      <span className="muted small">
        {food.kcal !== null ? t.kcalPer100(formatAmount(food.kcal, "kcal", LOCALE[lang])) : t.noKcal}
      </span>
    </Link>
  );
}
