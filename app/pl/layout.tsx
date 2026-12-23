// Root layout for the Polish site (/pl)
import type { Metadata } from "next";
import "@fontsource/lato/400.css";
import "@fontsource/lato/700.css";
import "@fontsource/lato/900.css";
import "../globals.css";

export const metadata: Metadata = {
  title: "kcalifornia: miasto kalorii",
  description: "Kalorie i wartości odżywcze każdego produktu, ze źródłami.",
};

export default function PolishLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
