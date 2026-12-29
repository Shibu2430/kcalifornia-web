// Polish category page: /pl/produkty/<slug>, e.g. /pl/produkty/warzywa
import { Suspense } from "react";
import { CategoryPage, categoryMetadata } from "@/components/CategoryPage";

export async function generateMetadata(props: PageProps<"/pl/produkty/[category]">) {
  const { category } = await props.params;
  return categoryMetadata(category, "pl");
}

async function Content(props: PageProps<"/pl/produkty/[category]">) {
  const { category } = await props.params;
  return <CategoryPage slug={category} lang="pl" />;
}

export default function Page(props: PageProps<"/pl/produkty/[category]">) {
  return (
    <Suspense fallback={<div className="container page muted">Wczytywanie…</div>}>
      <Content {...props} />
    </Suspense>
  );
}
