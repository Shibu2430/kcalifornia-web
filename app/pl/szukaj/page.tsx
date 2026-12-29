// Polish search: /pl/szukaj?q=pomidor
import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage } from "@/components/SearchPage";

// Wyniki wyszukiwania nie są dla Google: powtarzają strony produktów
export const metadata: Metadata = { title: "Szukaj | kcalifornia", robots: { index: false, follow: true } };

async function Content(props: PageProps<"/pl/szukaj">) {
  const { q } = await props.searchParams;
  return <SearchPage lang="pl" q={typeof q === "string" ? q : ""} />;
}

export default function Page(props: PageProps<"/pl/szukaj">) {
  return (
    <Suspense fallback={<div className="container page muted">Wczytywanie…</div>}>
      <Content {...props} />
    </Suspense>
  );
}
