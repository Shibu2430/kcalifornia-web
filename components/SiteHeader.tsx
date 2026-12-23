import Link from "next/link";
import { Skyline, Wordmark } from "./Logo";

// otherLangHref: the same page in the other language, if it exists
export function SiteHeader({ otherLangHref }: { otherLangHref?: string | null }) {
  return (
    <header className="site-header">
      <div className="container header-row">
        <Link href="/" className="brand" aria-label="kcalifornia home">
          <Skyline />
          <Wordmark />
        </Link>

        <form className="header-search" role="search" action="/search">
          <label htmlFor="q" className="sr-only">Search foods</label>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f6168" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input id="q" name="q" type="search" placeholder="e.g. tomato calories" />
        </form>

        <nav aria-label="Main" className="main-nav">
          <Link href="/">Foods</Link>
          <Link href="#">Research</Link>
          <Link href="#">Health</Link>
          <Link href="#">Methodology</Link>
        </nav>

        <div className="header-actions">
          <div className="lang-switch">
            {otherLangHref ? (
              <Link href={otherLangHref} lang="pl" hrefLang="pl">PL</Link>
            ) : (
              <span className="disabled" aria-disabled="true">PL</span>
            )}
            <span className="active" aria-current="true">EN</span>
          </div>
          <Link href="#" className="btn-dark">Get the app</Link>
        </div>
      </div>
    </header>
  );
}
