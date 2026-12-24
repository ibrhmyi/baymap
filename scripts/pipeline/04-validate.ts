import { existsSync } from "node:fs";
import records from "../../data/sf/records.json";
import restoredOrgs from "../../data/sf/restored-orgs.json";
import dossiers from "../../data/sf/dossiers.json";
import logoColors from "../../data/sf/logo-colors.json";
import blocked from "../../data/sf/maildrops.json";
import correctionsFile from "../../data/sf/corrections.json";

import { clean, sector, stage } from "./01-import-v1";
import { districts, indexAddresses } from "./02-geocode";
import { footprints, source } from "./03-footprints";
import { curatedColor } from "./brands";
import {
  kinds,
  street,
  validate,
  type Org,
  type Tenancy,
} from "../../src/lib/schema";

type Location = {
  address: string;
  ref: string;
  registration?: string;
  full?: string;
};

type DossierEntry = {
  tier?: "S" | "A" | "B" | "C";
  stage?: Org["stage"];
  founded?: number;
  valuation?: string;
  teamSize?: Org["teamSize"];
  editorialRankBoost?: number;
  brandColor?: string;
  founders?: string[];
  investors?: string[];
  productTags?: string[];
  links?: {
    x?: string;
    github?: string;
    linkedin?: string;
    careers?: string;
  };
  description?: string;
};

const dossierMap = dossiers as Record<string, DossierEntry>;
const logoColorMap = logoColors as Record<string, string>;

const aliases: Record<string, string[]> = {
  cursor: ["Anysphere"],
  superhuman: ["Grammarly"],
  eff: ["EFF"],
  ucsf: ["University of California San Francisco"],
  usf: ["USF"],
  sfsu: ["SFSU"],
  "y-combinator": ["YC"],
  a16z: ["a16z", "Andreessen Horowitz"],
  "bain-capital": ["Bain Capital Ventures", "BCV"],
  block: ["Square", "Cash App"],
  bytedance: ["TikTok"],
  ivp: ["Institutional Venture Partners"],
  "amazon-web-services": ["AWS"],
  "minerva-residence-hall": ["Minerva Residence Hall", "2550 Van Ness", "Minerva Van Ness Dorm"],
};

const anchors = new Set([
  "anthropic",
  "openai",
  "cursor",
  "salesforce",
  "uber",
  "airbnb",
  "y-combinator",
  "databricks",
  "scale-ai",
  "perplexity",
  "figma",
  "notion",
  "rippling",
  "stripe",
  "cloudflare",
  "doordash",
  "waymo",
]);

const featured = new Set(
  "cognition harvey mercor together-ai physical-intelligence sierra decagon langchain baseten vercel linear vanta brex supabase fireworks-ai deepgram postman ramp plaid coinbase dropbox discord reddit pinterest gusto benchling astranis elevenlabs minerva-university minerva-residence-hall ucsf usf sfsu cca uc-law-sf gladstone eff internet-archive frontier-tower shack15 south-park-commons hf0 founders-inc agi-house moscone-center superhuman ggu founders-fund sequoia a16z benchmark khosla lightspeed initialized sv-angel index-ventures general-catalyst first-round nfx craft-ventures felicis".split(
    " ",
  ),
);

const publicTech = new Set(
  "salesforce uber airbnb microsoft google apple reddit doordash lyft pinterest cloudflare adobe figma visa yelp asana dropbox instacart twilio samsara sofi coinbase block datadog mongodb fastly hubspot new-relic nextdoor pagerduty udemy eventbrite unity planet-labs affirm chime amazon-web-services linkedin intel slack autodesk docusign snap servicenow shopify paypal splunk nebius dolby atlassian okta ibm cisco hashicorp credit-karma stitch-fix allbirds hims-hers gap levi-strauss charles-schwab opendoor grove-collaborative weights-biases bytedance toast netskope omada-health goodrx expensify adyen afterpay king".split(
    " ",
  ),
);

function evidence(loc: Location) {
  if (loc.ref === "lease")
    return source(
      "Moraine CRE · SF office leases",
      "https://morainecre.com/resources/research/sf-ai-office-map/data/tenants.csv",
    );
  if (loc.ref.startsWith("https://")) {
    const host = new URL(loc.ref).hostname;
    if (/(^|\.)sec\.gov$/i.test(host))
      throw Error("Filing requires office evidence " + loc.address);
    return source(host, loc.ref);
  }
  if (!loc.registration?.startsWith(loc.ref + "-"))
    throw Error("Missing registration " + loc.address);
  return source(
    "DataSF · Registered Business Locations",
    "https://data.sf.gov/resource/g8m3-pdis.json?uniqueid=" + loc.registration,
  );
}

export function floorInfo(full: string, max: number, registered: boolean) {
  const suite = full.match(/(?:\b(?:suite|ste)\s+|#\s*)([\w-]+)/i)?.[1];
  const floor = Number(
    full.match(/\b(?:fl|floor)\s+(\d+)/i)?.[1] ??
      full.match(/\b(\d+)(?:st|nd|rd|th)?\s+(?:fl|flr|floor)\b/i)?.[1],
  );
  const inferred = suite?.match(/^(\d{3,4})[a-z]?$/i);
  const f = floor || (inferred ? Math.floor(Number(inferred[1]) / 100) : 0);
  if (!f || f > max) return { suite, floors: [] };
  return {
    suite,
    floors: [f],
    floorsSource: floor
      ? registered
        ? "registration"
        : "company"
      : "suite-heuristic",
  } as const;
}

function restoredFloors(row: { registryFull?: string; confidence: string }, max: number) {
  const info = floorInfo(row.registryFull ?? "", max, row.confidence === "registered");
  return { ...info, floors: [...info.floors] };
}

type Correction = {
  name?: string;
  domain?: string;
  formerly?: string;
  stage?: Org["stage"] | null;
  valuation?: string;
  oneLiner?: string;
  description?: string;
  tier?: "S" | "A" | "B" | "C";
  why?: string;
};
const corrections = Object.fromEntries(
  Object.entries(correctionsFile).filter(([k]) => !k.startsWith("_")),
) as Record<string, Correction>;

// Applies data/sf/corrections.json: renames, moved domains and acquisitions found by hand.
function correct<T extends { id: string; name: string; aliases?: string[]; links: { website?: string } }>(
  org: T,
): T {
  const fix = corrections[org.id];
  if (!fix) return org;
  const aliases = [...new Set([...(org.aliases ?? []), ...(fix.formerly ? [fix.formerly] : [])])].filter(
    (a) => a !== (fix.name ?? org.name),
  );
  return {
    ...org,
    ...(fix.name ? { name: fix.name } : {}),
    ...(fix.stage ? { stage: fix.stage } : {}),
    // null clears a stage that a source got wrong.
    ...(fix.stage === null ? { stage: undefined } : {}),
    ...(fix.valuation ? { valuation: fix.valuation } : {}),
    ...(fix.oneLiner ? { oneLiner: fix.oneLiner } : {}),
    ...(fix.description ? { description: fix.description } : {}),
    ...(fix.tier ? { tier: fix.tier } : {}),
    ...(fix.stage === "acquired" ? { status: "acquired" } : {}),
    ...(fix.domain
      ? { domain: fix.domain, links: { ...org.links, website: "https://" + fix.domain } }
      : {}),
    aliases: aliases.length ? aliases : undefined,
    ...(fix.formerly ? { formerly: fix.formerly } : {}),
  };
}

export function compile() {
  const unknown = Object.keys(corrections).filter(
    (id) => !records.some((r) => r.id === id) && !restoredOrgs.some((r) => r.id === id),
  );
  if (unknown.length) throw Error("Corrections for unknown orgs: " + unknown.join(", "));
  const buildings = footprints();
  const byBuildingId = new Map(buildings.map((b) => [b.id, b]));
  const index = indexAddresses(buildings);
  const tenancies: Tenancy[] = [];

  const baseOrgs = records.map((row) => {
    const { id, locations } = row;
    const kind = kinds.find((k) => k === row.sector) ?? "company";
    const sources = locations.map(evidence);
    locations.forEach((loc: Location, i) => {
      const b = index.get(street(loc.address));
      if (!b) throw Error("Unmapped " + id);
      const registered = !!loc.registration && !loc.ref.startsWith("https");
      const info = floorInfo(loc.full ?? "", b.floors, registered);
      tenancies.push({
        orgId: id,
        buildingId: b.id,
        address: loc.address,
        primary: i === 0,
        role:
          kind === "university" || id === "y-combinator" ? "campus" : "office",
        confidence: registered ? "registered" : "verified",
        source: sources[i],
        ...info,
        floors: [...info.floors],
      });
    });

    const name = clean(row.name);
    const isPublic = publicTech.has(id);
    const dos = dossierMap[id];
    const resolvedBrandColor =
      curatedColor(id) ??
      dos?.brandColor ??
      logoColorMap[id] ??
      undefined;
    const hasLogo = existsSync("public/logos/" + id + ".webp");

    return {
      id,
      name,
      aliases: aliases[id],
      legalName: name !== row.name ? row.name : undefined,
      kind,
      sector: kind === "company" ? sector(id, row.sector) : undefined,
      tags: [],
      stage: dos?.stage ?? (isPublic ? "public" : stage(row.stage ?? null)),
      bigTech: isPublic || undefined,
      founded: dos?.founded,
      teamSize: dos?.teamSize,
      valuation: dos?.valuation,
      founders: dos?.founders,
      investors: dos?.investors,
      productTags: dos?.productTags,
      editorialRankBoost: dos?.editorialRankBoost,
      description: dos?.description,
      oneLiner: row.oneLiner.trim().replace(/\.$/, ""),
      domain: row.domain,
      links: {
        website: "https://" + row.domain,
        careers: dos?.links?.careers || row.careers || undefined,
        x: dos?.links?.x,
        github: dos?.links?.github,
        linkedin: dos?.links?.linkedin,
      },
      yc:
        row.ycSlug && row.ycBatch
          ? { slug: row.ycSlug, batch: row.ycBatch }
          : undefined,
      status: row.stage === "Acquired" ? "acquired" : "active",
      tier:
        dos?.tier ??
        (anchors.has(id)
          ? "S"
          : featured.has(id)
            ? "A"
            : isPublic || kind !== "company"
              ? "B"
              : "C"),
      brandColor: resolvedBrandColor,
      sources,
      logo: hasLogo ? "/logos/" + id + ".webp" : undefined,
    };
  });

  const extraOrgs = restoredOrgs.map((row) => {
    const b = byBuildingId.get(row.buildingId);
    if (!b) throw Error("Unmapped restored building " + row.buildingId);
    const src = {
      ...source(row.sourceLabel, row.sourceUrl, row.checkedAt),
      ...(row.snippet ? { snippet: true as const } : {}),
    };

    tenancies.push({
      orgId: row.id,
      buildingId: b.id,
      address: b.addresses[0],
      primary: true,
      role: row.role as Tenancy["role"],
      confidence: (row.confidence === "registered" && (!b.commercial || !b.landUseSource)
        ? "approximate"
        : row.confidence) as Tenancy["confidence"],
      source: src,
      // Only the address in the source can say which floor; otherwise none.
      ...restoredFloors(row, b.floors),
    });

    const dos = dossierMap[row.id];
    const isPublic = publicTech.has(row.id) || !!row.bigTech;
    const resolvedBrandColor =
      curatedColor(row.id) ??
      dos?.brandColor ??
      logoColorMap[row.id] ??
      row.brandColor ??
      undefined;
    const hasLogo = existsSync("public/logos/" + row.id + ".webp");

    return {
      id: row.id,
      name: row.name,
      aliases: row.aliases,
      legalName: row.legalName,
      kind: row.kind as Org["kind"],
      sector: row.kind === "company" ? (row.sector as Org["sector"]) : undefined,
      tags: [],
      stage: (dos?.stage ?? row.stage) as Org["stage"],
      bigTech: isPublic || undefined,
      founded: dos?.founded ?? row.founded,
      teamSize: (dos?.teamSize ?? row.teamSize) as Org["teamSize"],
      valuation: dos?.valuation,
      founders: dos?.founders,
      investors: dos?.investors,
      productTags: dos?.productTags,
      editorialRankBoost: dos?.editorialRankBoost,
      description: dos?.description ?? row.description,
      approxLocation: (row as { approxLocation?: string }).approxLocation,
      oneLiner: row.oneLiner.trim().replace(/\.$/, ""),
      domain: row.domain,
      links: {
        website: row.domain ? "https://" + row.domain : undefined,
        careers: dos?.links?.careers || row.careers || undefined,
        x: dos?.links?.x,
        github: dos?.links?.github,
        linkedin: dos?.links?.linkedin,
      },
      yc:
        row.ycSlug && row.ycBatch
          ? { slug: row.ycSlug, batch: row.ycBatch }
          : undefined,
      status: "active" as const,
      tier: (dos?.tier ??
        (anchors.has(row.id)
          ? "S"
          : featured.has(row.id)
            ? "A"
            : isPublic && row.tier === "C"
              ? "B"
              : row.tier)) as Org["tier"],
      brandColor: resolvedBrandColor,
      sources: [src],
      logo: hasLogo ? "/logos/" + row.id + ".webp" : undefined,
    };
  });

  const orgs = [...baseOrgs, ...extraOrgs].map(correct);

  const data = validate(
    { orgs, buildings, tenancies },
    blocked,
    districts.features.map((f) => f.properties.id),
  );

  const top = data.orgs.filter((o) => ["S", "A"].includes(o.tier));
  const count = top.filter((o) =>
    tenancies.some(
      (t) =>
        t.orgId === o.id &&
        t.role !== "former" &&
        t.primary &&
        (t.confidence === "verified" || t.confidence === "registered"),
    ),
  ).length;
  if (!top.length || count / top.length < 0.95)
    throw Error("S/A verification below 95%: " + count + "/" + top.length);

  console.log(
    orgs.length,
    "organizations ·",
    buildings.length,
    "buildings ·",
    tenancies.length,
    "tenancies",
  );
  console.log("S/A primary tenancies verified:", count, "/", top.length);
  return data;
}
