import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <main id="main" style={{ padding: "160px var(--gutter) 96px" }}>
      <SiteHeader />
      <h1 className="heading">Page not found</h1>
      <p style={{ padding: "16px 0" }}>The address may be mistyped, or the page may have moved.</p>
      <Link className="link" href="/">
        Go to the home page
      </Link>
    </main>
  );
}
