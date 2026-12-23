import type { Metadata } from "next";
import { BayMap } from "@/components/BayMap";
import { brand, origin } from "@/lib/brand";

const url = origin + "/";
const image = origin + "/brand/og-home.jpg";
export const metadata: Metadata = {
  title: brand.name + " · " + brand.tagline,
  description:
    "A 3D map of San Francisco's tech companies, investors and institutions: which building each office is in, and who is hiring.",
  alternates: { canonical: url },
  openGraph: {
    title: brand.name,
    description: brand.tagline,
    url,
    siteName: brand.name,
    type: "website",
    images: [{ url: image, width: 1200, height: 630, alt: "BayMap: a 3D night view of downtown San Francisco" }],
  },
  twitter: {
    card: "summary_large_image",
    title: brand.name,
    description: brand.tagline,
    images: [image],
  },
};
export default function Home() {
  return <BayMap />;
}
