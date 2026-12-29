// Polish home page: /pl
import { Suspense } from "react";
import { HomePage, homeMetadata } from "@/components/HomePage";

export const metadata = homeMetadata("pl");

export default function StronaGlowna() {
  return (
    <Suspense fallback={<div className="container page muted">Wczytywanie…</div>}>
      <HomePage lang="pl" />
    </Suspense>
  );
}
