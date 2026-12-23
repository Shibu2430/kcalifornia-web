// Temporary English home page until the real one (Stage 2) is built
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function Home() {
  return (
    <>
      <SiteHeader lang="en" otherLangHref="/pl" />
      <main className="container page">
        <h1 style={{ fontSize: 40, fontWeight: 900, margin: "24px 0 8px" }}>kcalifornia</h1>
        <p className="muted">The home page comes in Stage 2. Pages built so far:</p>
        <ul>
          <li><Link href="/food/tomato">Tomato</Link></li>
        </ul>
      </main>
      <SiteFooter lang="en" />
    </>
  );
}
