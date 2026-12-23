// Temporary Polish home page until the real one (Stage 2) is built
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function StronaGlowna() {
  return (
    <>
      <SiteHeader lang="pl" otherLangHref="/" />
      <main className="container page">
        <h1 style={{ fontSize: 40, fontWeight: 900, margin: "24px 0 8px" }}>kcalifornia</h1>
        <p className="muted">Strona główna powstanie w etapie 2. Gotowe strony:</p>
        <ul>
          <li><Link href="/pl/produkt/pomidor">Pomidor</Link></li>
        </ul>
      </main>
      <SiteFooter lang="pl" />
    </>
  );
}
