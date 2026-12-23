import { createHash } from "node:crypto";
import type { Metadata } from "next";
import { brand, origin } from "./brand";
import { catalog, route } from "./static";
import { path } from "./view";
import { officeAddress, tenancyAt, type Selection } from "./catalog";

export function social(kind: Selection["kind"], id: string) {
  const view = route(kind, id);
  const { site, org, title } = view;
  const buildings =
    kind === "district" ? catalog.sites.filter((b) => b.district === id) : [];
  const tenants = site?.tenants ?? buildings.flatMap((b) => b.tenants);
  const total = new Set(tenants.map((t) => t.orgId)).size;
  const count = total + (total === 1 ? " organization" : " organizations");
  const occupant = site && org && tenancyAt(site, org.id);
  const address = occupant ? officeAddress(occupant) : site?.addresses[0];
  const subtitle =
    org?.oneLiner ??
    (site
      ? count +
        " · " +
        (site.estimatedFloors ? "~" : "") +
        site.floors +
        " floors"
      : count + " across " + buildings.length + " buildings");
  const location = org
    ? address + " · " + view.district
    : site
      ? [title !== address && address, view.district, "San Francisco"]
          .filter(Boolean)
          .join(" · ")
      : "San Francisco";
  const hiring = org
    ? org.hire
      ? 1
      : 0
    : new Set(tenants.filter((t) => t.org.hire).map((t) => t.orgId)).size;
  const badge = org?.roles
    ? "Hiring · " + org.roles + " SF roles"
    : org?.hire
      ? "Hiring via YC"
      : hiring
        ? hiring + " hiring"
        : undefined;
  // Buildings to light up on the card's map.
  const lit = org
    ? (catalog.offices.get(org.id) ?? []).map((b) => b.id)
    : site
      ? [site.id]
      : buildings.map((b) => b.id);
  return {
    title,
    subtitle,
    location,
    badge,
    lit,
    logo: org?.logo,
    site: site ?? buildings.sort((a, b) => b.heightM - a.heightM)[0],
    active: org?.id,
    url: origin + path(view.selection),
  };
}
export function metadata(kind: Selection["kind"], id: string): Metadata {
  const card = social(kind, id);
  const hash = createHash("sha256")
    .update(JSON.stringify(card))
    .update(process.env.VERCEL_GIT_COMMIT_SHA ?? "v2")
    .digest("hex")
    .slice(0, 12);
  const title = card.title + " · " + brand.name;
  const description = card.subtitle + " · " + card.location;
  const image =
    process.env.STATIC_EXPORT === "1"
      ? origin + "/og/" + kind + "/" + id + ".png?v=" + hash
      : origin + "/api/og?type=" + kind + "&id=" + id + "&v=" + hash;
  return {
    title,
    description,
    alternates: { canonical: card.url },
    openGraph: {
      title,
      description,
      url: card.url,
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
