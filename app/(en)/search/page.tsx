// English search: /search?q=tomato
import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchPage } from "@/components/SearchPage";

// Search results are not for Google: they repeat the food pages
export const metadata: Metadata = { title: "Search | kcalifornia", robots: { index: false, follow: true } };

async function Content(props: PageProps<"/search">) {
  const { q } = await props.searchParams;
  return <SearchPage lang="en" q={typeof q === "string" ? q : ""} />;
}

export default function Page(props: PageProps<"/search">) {
  return (
    <Suspense fallback={<div className="container page muted">Loading…</div>}>
      <Content {...props} />
    </Suspense>
  );
}
