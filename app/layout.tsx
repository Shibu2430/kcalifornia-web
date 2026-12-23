import type { Metadata } from "next";
// Lato, served from our own site (no requests to Google)
import "@fontsource/lato/400.css";
import "@fontsource/lato/700.css";
import "@fontsource/lato/900.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "kcalifornia: the city of calories",
  description: "Calories and nutrition facts for every food, with sources.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: browser extensions sometimes add classes to <html>
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
