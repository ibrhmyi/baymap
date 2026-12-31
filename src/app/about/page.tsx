import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { directory } from "@/lib/catalog";
import { catalog } from "@/lib/static";
import { brand, origin, SUGGEST_EDIT_URL } from "@/lib/brand";
export const metadata = {
  title: "About & sources · " + brand.name,
  description:
    "How BayMap verifies San Francisco offices, maps buildings and counts open roles.",
  alternates: { canonical: origin + "/about/" },
  openGraph: {
    title: "About & sources · " + brand.name,
    url: origin + "/about/",
    siteName: brand.name,
    images: [{ url: origin + "/brand/og-home.jpg", width: 1200, height: 630 }],
  },
};
export default function About() {
  const verified = catalog.sites
    .flatMap((b) => b.tenants)
    .filter((t) => t.primary && t.confidence === "verified").length;
  const current = directory(catalog, undefined, undefined);
  const jobs = current.filter((t) => t.org.hiring);
  return (
    <main className="about">
      <Link className="back" href="/" prefetch={false}>
        <ChevronLeft size={16} aria-hidden="true" /> {brand.name}
      </Link>
      <h1>About &amp; sources</h1>
      <p>{brand.tagline}</p>
      <p>
        The map covers {current.length} organizations in{" "}
        {catalog.sites.length} buildings. We verified {verified} primary offices
        through company publications and lease records.
      </p>
      <h2>Offices</h2>
      <p>
        Each profile links to evidence for that address. “Registered” means a
        business registration at a commercial property. The team may work
        elsewhere. We exclude private homes, virtual mailboxes and filing
        addresses without separate office evidence. Search also includes former
        offices, labeled on their profiles. Counts reflect current tenants.
      </p>
      <h2>Buildings and floors</h2>
      <p>
        We match street addresses to footprints with the City’s Enterprise
        Addressing System. Building geometry and heights come from DataSF,
        OpenStreetMap and published building records. A tilde marks an estimated
        floor or floor count. Where no source names a company’s floor, its profile
        says so and no floor lights up. Select a building to see its tenants and source.
      </p>
      <p>
        The city follows San Francisco’s terrain and measured building heights.
        We model landmarks by hand from their published shapes.
        USDA and USGS aerial imagery supplies the landscape colors, paths and
        meadows. We use the City’s curb lines and recorded sidewalk widths
        where available. Crosswalks follow mapped intersections with high-visibility
        markings or pedestrian signals. Crossing placement, office interiors,
        window lighting and pier details are illustrative.
      </p>
      <h2>Hiring</h2>
      <p>
        {jobs.length} companies have hiring data.{" "}
        {jobs.filter((t) => t.org.hire).length} show openings. We count roles that
        explicitly list San Francisco, excluding South San Francisco and general
        Bay Area listings. Remote roles appear separately. YC flags describe
        company-wide hiring.
      </p>
      <p>
        Public feeds include Greenhouse, Ashby, Lever, Workable, SmartRecruiters
        and YC via yc-oss. Refreshes are scheduled twice daily. During outages
        we keep the last successful check for up to seven days. Each profile
        shows the check time when available.
      </p>
      <p>
        <a href={SUGGEST_EDIT_URL}>Suggest an edit / Add organization ↗</a>
      </p>
      <footer>
        <a href="https://data.sfgov.org/">DataSF</a> ·{" "}
        <a href="https://data.sf.gov/d/3psu-pn9h">Street centerlines</a> ·{" "}
        <a href="https://data.sf.gov/d/emxt-b6yg">Curbs and islands</a> ·{" "}
        <a href="https://data.sf.gov/d/4g86-grxu">Sidewalk widths</a> ·{" "}
        <a href="https://data.sf.gov/d/g9zy-srvv">Crosswalks</a> ·{" "}
        <a href="https://data.sf.gov/d/ybh5-27n2">Traffic signals</a> ·{" "}
        <a href="https://data.sfgov.org/d/ynuv-fyni">
          Buildings: DataSF footprints and LiDAR heights
        </a>{" "}
        ·{" "}
        <a href="https://openfreemap.org/">OpenFreeMap</a> ·{" "}
        <a href="https://openmaptiles.org/">OpenMapTiles</a> ·{" "}
        <a href="https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer">
          USDA and USGS aerial imagery
        </a>{" "}
        ·{" "}
        <a href="https://registry.opendata.aws/terrain-tiles/">
          Terrain: USGS 3DEP via AWS Terrain Tiles
        </a>{" "}
        ·{" "}
        <a href="https://www.openstreetmap.org/copyright">
          © OpenStreetMap contributors
        </a>
      </footer>
    </main>
  );
}
