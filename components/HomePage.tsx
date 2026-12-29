// The home page in either language, from Greg's design (page 3):
// search, districts (categories), most searched, colour legend, app band.
import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, getFoodList, type Lang } from "@/lib/directus";
import { T, categoryHref, districtStyle, homeHref, productHref, searchHref } from "@/lib/i18n";
import { FoodCard } from "./FoodCard";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function homeMetadata(lang: Lang): Metadata {
  const t = T[lang];
  return {
    title: t.homeTitle,
    description: t.homeDescription,
    alternates: {
      canonical: homeHref(lang),
      languages: { en: "/", pl: "/pl", "x-default": "/" },
    },
  };
}

export async function HomePage({ lang }: { lang: Lang }) {
  const t = T[lang];
  const [foods, categories] = await Promise.all([getFoodList(lang), getCategories(lang)]);
  const enSlugOf = (categoryId: string | null) => categories.find((c) => c.id === categoryId)?.enSlug ?? null;
  const top = foods.slice(0, 4);

  return (
    <>
      <SiteHeader lang={lang} otherLangHref={homeHref(lang === "en" ? "pl" : "en")} />
      <main className="container page home">
        <section className="home-hero">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1>{t.homeH1}</h1>
          <p className="lead">{t.homeLead}</p>
          <form className="big-search" role="search" action={searchHref(lang)}>
            <label htmlFor="home-q" className="sr-only">{t.searchLabel}</label>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5f6168" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <input id="home-q" name="q" type="search" placeholder={t.searchPlaceholder} />
            <button type="submit" className="btn-dark">{t.searchButton}</button>
          </form>
          {top.length > 0 && (
            <div className="chips examples">
              {top.map((f) => (
                <Link key={f.slug} href={productHref(lang, f.slug)} className="chip">
                  {t.searchExample(f.name)}
                </Link>
              ))}
            </div>
          )}
        </section>

        {categories.length > 0 && (
          <section aria-labelledby="districts">
            <h2 id="districts" className="section-title">{t.districts}</h2>
            <div className="districts">
              {categories.map((c) => {
                const d = districtStyle(c.enSlug);
                return (
                  <Link key={c.id} href={categoryHref(lang, c.slug)} className="district">
                    <span className="district-mark" style={{ background: d.color, borderRadius: d.radius }} aria-hidden="true" />
                    <span className="district-name">{c.name}</span>
                    <span className="muted small">{t.foodsCount(c.count)}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <section className="home-split">
          {top.length > 0 && (
            <div aria-labelledby="most-searched">
              <h2 id="most-searched" className="section-title">{t.mostSearched}</h2>
              <div className="food-grid">
                {top.map((f) => (
                  <FoodCard key={f.slug} lang={lang} food={f} enSlug={enSlugOf(f.categoryId)} />
                ))}
              </div>
            </div>
          )}
          <aside className="card legend-card" aria-labelledby="how-to-read">
            <h2 id="how-to-read">{t.howToRead}</h2>
            <ul>
              <li><Star />{t.legend[0]} · {t.legendLong[0]}</li>
              <li><Ring color="#3aa346" />{t.legend[1]} · {t.legendLong[1]}</li>
              <li><Ring color="#d99a00" />{t.legend[2]} · {t.legendLong[2]}</li>
              <li><Ring color="#c7365f" />{t.legend[3]} · {t.legendLong[3]}</li>
            </ul>
            <p className="muted small">{t.legendNote}</p>
          </aside>
        </section>

        <section className="app-band" aria-labelledby="app-band">
          <h2 id="app-band">{t.appTitle}</h2>
          <p>{t.appText}</p>
        </section>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

function Ring({ color }: { color: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="none" stroke={color} strokeWidth="3" />
    </svg>
  );
}

function Star() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="#e39d57" />
    </svg>
  );
}
