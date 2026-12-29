// English home page: /
import { Suspense } from "react";
import { HomePage, homeMetadata } from "@/components/HomePage";

export const metadata = homeMetadata("en");

export default function Home() {
  return (
    <Suspense fallback={<div className="container page muted">Loading…</div>}>
      <HomePage lang="en" />
    </Suspense>
  );
}
