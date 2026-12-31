import type { Metadata, Viewport } from "next";
import { Sofia_Sans } from "next/font/google";
import localFont from "next/font/local";
import { Cursor } from "@/components/cursor";
import { SkipLink } from "@/components/section-link";
import { SmoothScroll } from "@/components/smooth-scroll";
import { site } from "@/content/site";
import "./globals.css";

// Bricolage Grotesque, already condensed and ExtraBold. Safari on iPhone ignores the
// width of a variable font on a canvas, where the headline gets its colours.
const display = localFont({
  src: "./fonts/bricolage-grotesque-condensed-extrabold.woff2",
  weight: "800",
  variable: "--font-display",
});
const text = Sofia_Sans({ subsets: ["latin"], variable: "--font-text" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: `${site.fullName}, ${site.role.toLowerCase()}`,
    template: `%s, ${site.fullName}`,
  },
  description: site.description,
  openGraph: { type: "website", siteName: site.fullName },
};

export const viewport: Viewport = { themeColor: "#110a11", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${text.variable}`}>
      <body>
        <div className="page">
          <SkipLink />
          {children}
        </div>
        <Cursor />
        <SmoothScroll />
      </body>
    </html>
  );
}
