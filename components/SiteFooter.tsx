import Link from "next/link";
import { Wordmark } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-row">
        <Wordmark />
        <Link href="#">Data sources</Link>
        <Link href="#">Rating methodology</Link>
        <Link href="#">About</Link>
        <span className="footer-note">
          Data: USDA FoodData Central and other open databases. Values may be combined and recalculated.
        </span>
      </div>
    </footer>
  );
}
