import Link from "next/link";
import type { Lang } from "@/lib/directus";
import { T, homeHref } from "@/lib/i18n";
import { Skyline, Wordmark } from "./Logo";

// otherLangHref: the same page in the other language, if it exists
export function SiteHeader({ lang, otherLangHref }: { lang: Lang; otherLangHref?: string | null }) {
  const t = T[lang];
  const other: Lang = lang === "en" ? "pl" : "en";
  const switchItems = (["pl", "en"] as Lang[]).map((l) =>
    l === lang ? (
      <span key={l} className="active" aria-current="true">{l.toUpperCase()}</span>
    ) : otherLangHref ? (
      <Link key={l} href={otherLangHref} lang={other} hrefLang={other}>{l.toUpperCase()}</Link>
    ) : (
      <span key={l} className="disabled" aria-disabled="true">{l.toUpperCase()}</span>
    ),
  );

  return (
    <header className="site-header">
      <div className="container header-row">
        <Link href={homeHref(lang)} className="brand" aria-label={t.home}>
          <Skyline />
          <Wordmark />
        </Link>

        <form className="header-search" role="search" action={lang === "en" ? "/search" : "/pl/szukaj"}>
          <label htmlFor="q" className="sr-only">{t.searchLabel}</label>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f6168" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input id="q" name="q" type="search" placeholder={t.searchPlaceholder} />
        </form>

        <nav aria-label="Main" className="main-nav">
          <Link href={homeHref(lang)}>{t.nav[0]}</Link>
          <Link href="#">{t.nav[1]}</Link>
          <Link href="#">{t.nav[2]}</Link>
          <Link href="#">{t.nav[3]}</Link>
        </nav>

        <div className="header-actions">
          <div className="lang-switch">{switchItems}</div>
          <Link href="#" className="btn-dark">{t.getApp}</Link>
        </div>
      </div>
    </header>
  );
}
