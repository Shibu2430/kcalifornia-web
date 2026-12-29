// English category page: /foods/<slug>, e.g. /foods/vegetables
import { Suspense } from "react";
import { CategoryPage, categoryMetadata } from "@/components/CategoryPage";

export async function generateMetadata(props: PageProps<"/foods/[category]">) {
  const { category } = await props.params;
  return categoryMetadata(category, "en");
}

async function Content(props: PageProps<"/foods/[category]">) {
  const { category } = await props.params;
  return <CategoryPage slug={category} lang="en" />;
}

export default function Page(props: PageProps<"/foods/[category]">) {
  return (
    <Suspense fallback={<div className="container page muted">Loading…</div>}>
      <Content {...props} />
    </Suspense>
  );
}
