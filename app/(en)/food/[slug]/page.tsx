// English product page: /food/<slug>, e.g. /food/tomato
import { Suspense } from "react";
import { ProductPage, productMetadata } from "@/components/ProductPage";

export async function generateMetadata(props: PageProps<"/food/[slug]">) {
  const { slug } = await props.params;
  return productMetadata(slug, "en");
}

async function Content(props: PageProps<"/food/[slug]">) {
  const { slug } = await props.params;
  return <ProductPage slug={slug} lang="en" />;
}

export default function Page(props: PageProps<"/food/[slug]">) {
  return (
    <Suspense fallback={<div className="container page muted">Loading…</div>}>
      <Content {...props} />
    </Suspense>
  );
}
