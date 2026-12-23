// Polish product page: /pl/produkt/<slug>, e.g. /pl/produkt/pomidor
import { Suspense } from "react";
import { ProductPage, productMetadata } from "@/components/ProductPage";

export async function generateMetadata(props: PageProps<"/pl/produkt/[slug]">) {
  const { slug } = await props.params;
  return productMetadata(slug, "pl");
}

async function Content(props: PageProps<"/pl/produkt/[slug]">) {
  const { slug } = await props.params;
  return <ProductPage slug={slug} lang="pl" />;
}

export default function Page(props: PageProps<"/pl/produkt/[slug]">) {
  return (
    <Suspense fallback={<div className="container page muted">Wczytywanie…</div>}>
      <Content {...props} />
    </Suspense>
  );
}
