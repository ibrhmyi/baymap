import "maplibre-gl/dist/maplibre-gl.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../styles/tokens.css";
import "./globals.css";
import "../styles/spatial.css";
import { brand } from "@/lib/brand";
import { base } from "@/lib/catalog";
export const metadata = {
  title: brand.name,
  description: brand.tagline,
  icons: {
    icon: [
      { url: base + "/brand/favicon.ico" },
      { url: base + "/brand/favicon.svg", type: "image/svg+xml" },
    ],
    apple: base + "/brand/apple-touch-icon.png",
  },
};
// A shared full-screen view is known only by its query, which the exported page
// cannot see. Marked before the first paint, it does not open on the panel and
// skyline of the plain page (spatial.css). BayMap lifts the mark as it takes over.
const scene = 'if(/[?&](landmark=.|view=3d)/.test(location.search))document.documentElement.dataset.scene=""';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scene }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
