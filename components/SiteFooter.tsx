import Link from "next/link";
import type { Lang } from "@/lib/directus";
import { T } from "@/lib/i18n";
import { Wordmark } from "./Logo";

export function SiteFooter({ lang }: { lang: Lang }) {
  const t = T[lang];
  return (
    <footer className="site-footer">
      <div className="container footer-row">
        <Wordmark />
        {t.footer.map((f) => (
          <Link key={f} href="#">{f}</Link>
        ))}
        <span className="footer-note">{t.footerNote}</span>
      </div>
    </footer>
  );
}
