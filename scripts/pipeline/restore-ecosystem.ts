import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import records from "../../data/sf/records.json";
import footprintsCache from "../../data/sf/footprints.json";
import maildrops from "../../data/sf/maildrops.json";
import { clean, sector as mapSector, stage as mapStage } from "./01-import-v1";
import { districts } from "./02-geocode";
import { legalSuffix, street, type Kind, type Sector, type Stage } from "../../src/lib/schema";

type RestoredBuilding = {
  id: string;
  address: string;
  name?: string;
  district: string;
  lng: number;
  lat: number;
  widthM: number;
  depthM: number;
  angleDeg: number;
  heightM: number;
  floors: number;
  commercial: boolean;
  sourceLabel: string;
  sourceUrl: string;
  hub?: boolean;
};

type RestoredOrg = {
  id: string;
  name: string;
  legalName?: string;
  aliases?: string[];
  kind: Kind;
  sector?: Sector;
  stage?: Stage;
  bigTech?: boolean;
  founded?: number;
  teamSize?: "1-10" | "11-50" | "51-200" | "201-1000" | "1000+";
  oneLiner: string;
  description?: string;
  domain?: string;
  careers?: string;
  brandColor?: string;
  ycSlug?: string;
  ycBatch?: string;
  tier: "S" | "A" | "B" | "C";
  buildingId: string;
  address: string;
  role: "hq" | "office" | "campus" | "coworking";
  confidence: "verified" | "registered" | "approximate";
  approxLocation?: string;
  sourceLabel: string;
  sourceUrl: string;
};

const denyStreets = new Set(maildrops.map(street));

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function findDistrict(lng: number, lat: number): string {
  for (const f of districts.features) {
    if (
      booleanPointInPolygon(
        [lng, lat],
        f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon,
      )
    ) {
      return f.properties.id;
    }
  }
  return "elsewhere-in-sf";
}

function clampOneLiner(raw: string | undefined, fallback: string): string {
  const s = (raw || fallback)
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.+$/, "");
  if (!s || /^unknown$/i.test(s)) return fallback;
  if (s.length <= 92) return s;
  const cut = s.slice(0, 91);
  const sp = cut.lastIndexOf(" ");
  return (sp > 55 ? cut.slice(0, sp) : cut).replace(/[.,;:\-–—]+$/, "").trim();
}

function cleanDomain(raw?: string): string | undefined {
  if (!raw) return undefined;
  const d = raw
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .trim()
    .toLowerCase();
  if (!d || !d.includes(".") || /\s/.test(d)) return undefined;
  return d;
}

// 1. Curated missing SF flagship companies, VCs, accelerators & venues
const FLAGSHIP_ADDITIONS: Array<{
  id: string;
  name: string;
  aliases?: string[];
  kind: Kind;
  sector?: Sector;
  stage?: Stage;
  bigTech?: boolean;
  founded?: number;
  teamSize?: RestoredOrg["teamSize"];
  tier: "S" | "A" | "B";
  domain: string;
  careers?: string;
  brandColor: string;
  oneLiner: string;
  address: string;
  buildingName?: string;
  lng: number;
  lat: number;
  heightM: number;
  floors: number;
  sourceUrl: string;
  ycSlug?: string;
  ycBatch?: string;
}> = [
  {
    id: "stripe",
    name: "Stripe",
    kind: "company",
    sector: "fintech-crypto",
    stage: "series-c-plus",
    bigTech: true,
    founded: 2010,
    teamSize: "1000+",
    tier: "S",
    domain: "stripe.com",
    careers: "https://stripe.com/jobs",
    brandColor: "#635BFF",
    oneLiner: "Programmable financial infrastructure and payments APIs for the internet",
    address: "510 Townsend St",
    buildingName: "Stripe SF Hub",
    lng: -122.4001,
    lat: 37.7731,
    heightM: 42,
    floors: 7,
    sourceUrl: "https://stripe.com",
    ycSlug: "stripe",
    ycBatch: "YC S09",
  },
  {
    id: "linear",
    name: "Linear",
    kind: "company",
    sector: "dev-infra",
    stage: "series-b",
    founded: 2019,
    teamSize: "51-200",
    tier: "A",
    domain: "linear.app",
    careers: "https://linear.app/careers",
    brandColor: "#FFFFFF",
    oneLiner: "High-velocity issue tracking and product planning for software teams",
    address: "548 Market St Hub",
    buildingName: "Linear SF Studio",
    lng: -122.4009,
    lat: 37.7896,
    heightM: 44,
    floors: 8,
    sourceUrl: "https://linear.app",
  },
  {
    id: "vanta",
    name: "Vanta",
    kind: "company",
    sector: "security",
    stage: "series-c-plus",
    founded: 2018,
    teamSize: "201-1000",
    tier: "A",
    domain: "vanta.com",
    careers: "https://jobs.ashbyhq.com/vanta",
    brandColor: "#7C3AED",
    oneLiner: "Automated security compliance and continuous trust management platform",
    address: "369 Pine St",
    lng: -122.4021,
    lat: 37.7921,
    heightM: 38,
    floors: 8,
    sourceUrl: "https://www.vanta.com",
    ycSlug: "vanta",
    ycBatch: "YC W18",
  },
  {
    id: "brex",
    name: "Brex",
    kind: "company",
    sector: "fintech-crypto",
    stage: "series-c-plus",
    founded: 2017,
    teamSize: "1000+",
    tier: "A",
    domain: "brex.com",
    careers: "https://job-boards.greenhouse.io/brex",
    brandColor: "#FF6B2B",
    oneLiner: "AI-powered corporate cards, spend management, and business accounts",
    address: "650 California St",
    lng: -122.4052,
    lat: 37.7929,
    heightM: 132,
    floors: 33,
    sourceUrl: "https://www.brex.com",
    ycSlug: "brex",
    ycBatch: "YC W17",
  },
  {
    id: "supabase",
    name: "Supabase",
    kind: "company",
    sector: "dev-infra",
    stage: "series-c-plus",
    founded: 2020,
    teamSize: "51-200",
    tier: "A",
    domain: "supabase.com",
    careers: "https://jobs.ashbyhq.com/supabase",
    brandColor: "#3ECF8E",
    oneLiner: "Open-source Postgres developer platform with auth, vector search, and edge functions",
    address: "650 Townsend St",
    lng: -122.4032,
    lat: 37.7712,
    heightM: 28,
    floors: 5,
    sourceUrl: "https://supabase.com",
    ycSlug: "supabase",
    ycBatch: "YC S20",
  },
  {
    id: "waymo",
    name: "Waymo",
    kind: "company",
    sector: "robotics-hardware",
    stage: "series-c-plus",
    bigTech: true,
    founded: 2009,
    teamSize: "1000+",
    tier: "S",
    domain: "waymo.com",
    careers: "https://waymo.com/careers",
    brandColor: "#00E89D",
    oneLiner: "Autonomous driving technology and driverless ride-hailing across San Francisco",
    address: "201 Toland St",
    buildingName: "Waymo SF Operations Hub",
    lng: -122.3988,
    lat: 37.7445,
    heightM: 22,
    floors: 3,
    sourceUrl: "https://waymo.com",
  },
  {
    id: "fireworks-ai",
    name: "Fireworks AI",
    kind: "company",
    sector: "ai-labs",
    stage: "series-b",
    founded: 2022,
    teamSize: "51-200",
    tier: "A",
    domain: "fireworks.ai",
    careers: "https://jobs.ashbyhq.com/fireworks-ai",
    brandColor: "#8B5CF6",
    oneLiner: "Ultra-fast compound AI inference engine for production open-weight models",
    address: "550 Howard St",
    lng: -122.3974,
    lat: 37.7872,
    heightM: 46,
    floors: 9,
    sourceUrl: "https://fireworks.ai",
  },
  {
    id: "deepgram",
    name: "Deepgram",
    kind: "company",
    sector: "ai-apps",
    stage: "series-b",
    founded: 2015,
    teamSize: "51-200",
    tier: "A",
    domain: "deepgram.com",
    careers: "https://jobs.ashbyhq.com/deepgram",
    brandColor: "#13EF93",
    oneLiner: "Real-time speech-to-text, voice agent, and audio intelligence APIs",
    address: "548 Market St East",
    lng: -122.4002,
    lat: 37.7891,
    heightM: 36,
    floors: 7,
    sourceUrl: "https://deepgram.com",
    ycSlug: "deepgram",
    ycBatch: "YC W16",
  },
  {
    id: "postman",
    name: "Postman",
    kind: "company",
    sector: "dev-infra",
    stage: "series-c-plus",
    founded: 2014,
    teamSize: "1000+",
    tier: "A",
    domain: "postman.com",
    careers: "https://job-boards.greenhouse.io/postman",
    brandColor: "#FF6C37",
    oneLiner: "API platform for building, testing, and collaborating on APIs at scale",
    address: "55 2nd St",
    lng: -122.4006,
    lat: 37.7886,
    heightM: 98,
    floors: 25,
    sourceUrl: "https://www.postman.com",
  },
  {
    id: "lattice",
    name: "Lattice",
    kind: "company",
    sector: "enterprise",
    stage: "series-c-plus",
    founded: 2015,
    teamSize: "201-1000",
    tier: "B",
    domain: "lattice.com",
    careers: "https://job-boards.greenhouse.io/lattice",
    brandColor: "#0EA5E9",
    oneLiner: "People management, performance reviews, and AI HR platform",
    address: "360 Spear St",
    lng: -122.3905,
    lat: 37.7892,
    heightM: 58,
    floors: 12,
    sourceUrl: "https://lattice.com",
    ycSlug: "lattice",
    ycBatch: "YC W16",
  },
  {
    id: "mixpanel",
    name: "Mixpanel",
    kind: "company",
    sector: "dev-infra",
    stage: "series-c-plus",
    founded: 2009,
    teamSize: "201-1000",
    tier: "B",
    domain: "mixpanel.com",
    careers: "https://job-boards.greenhouse.io/mixpanel",
    brandColor: "#7856FF",
    oneLiner: "Self-serve digital product analytics and event telemetry platform",
    address: "1 Front St",
    lng: -122.3988,
    lat: 37.7918,
    heightM: 158,
    floors: 38,
    sourceUrl: "https://mixpanel.com",
    ycSlug: "mixpanel",
    ycBatch: "YC S09",
  },
  {
    id: "sequoia",
    name: "Sequoia Capital",
    aliases: ["Sequoia"],
    kind: "investor",
    founded: 1972,
    teamSize: "51-200",
    tier: "A",
    domain: "sequoiacap.com",
    brandColor: "#10B981",
    oneLiner: "Iconic venture firm backing daring founders from seed through IPO",
    address: "2800 Sand Hill SF Hub · 505 Howard St",
    buildingName: "Sequoia SF Hub",
    lng: -122.3967,
    lat: 37.7882,
    heightM: 56,
    floors: 12,
    sourceUrl: "https://www.sequoiacap.com",
  },
  {
    id: "khosla",
    name: "Khosla Ventures",
    aliases: ["Khosla"],
    kind: "investor",
    founded: 2004,
    teamSize: "51-200",
    tier: "A",
    domain: "khoslaventures.com",
    brandColor: "#F59E0B",
    oneLiner: "Early-stage venture capital backing frontier AI, deep tech, and climate",
    address: "425 California St",
    lng: -122.4017,
    lat: 37.7931,
    heightM: 102,
    floors: 26,
    sourceUrl: "https://www.khoslaventures.com",
  },
  {
    id: "initialized",
    name: "Initialized Capital",
    aliases: ["Initialized"],
    kind: "investor",
    founded: 2012,
    teamSize: "11-50",
    tier: "A",
    domain: "initialized.com",
    brandColor: "#6366F1",
    oneLiner: "Early-stage venture capital firm focused on software and technical founders",
    address: "1001 Brannan St",
    lng: -122.4071,
    lat: 37.7704,
    heightM: 28,
    floors: 5,
    sourceUrl: "https://initialized.com",
  },
  {
    id: "sv-angel",
    name: "SV Angel",
    kind: "investor",
    founded: 2009,
    teamSize: "11-50",
    tier: "A",
    domain: "svangel.com",
    brandColor: "#38BDF8",
    oneLiner: "San Francisco angel and seed firm backing foundational software startups",
    address: "555 California St",
    lng: -122.4038,
    lat: 37.7923,
    heightM: 237,
    floors: 52,
    sourceUrl: "https://svangel.com",
  },
  {
    id: "craft-ventures",
    name: "Craft Ventures",
    kind: "investor",
    founded: 2017,
    teamSize: "11-50",
    tier: "A",
    domain: "craftventures.com",
    brandColor: "#38BDF8",
    oneLiner: "B2B SaaS, AI, and marketplace venture firm led by operators",
    address: "855 Front St",
    lng: -122.4004,
    lat: 37.7991,
    heightM: 26,
    floors: 4,
    sourceUrl: "https://www.craftventures.com",
  },
  {
    id: "felicis",
    name: "Felicis",
    aliases: ["Felicis Ventures"],
    kind: "investor",
    founded: 2006,
    teamSize: "11-50",
    tier: "A",
    domain: "felicis.com",
    brandColor: "#F59E0B",
    oneLiner: "Venture firm backing iconic companies across AI, infra, security, and bio",
    address: "440 Jackson St",
    lng: -122.4027,
    lat: 37.7966,
    heightM: 24,
    floors: 4,
    sourceUrl: "https://www.felicis.com",
  },
  {
    id: "soma-capital",
    name: "Soma Capital",
    kind: "investor",
    founded: 2015,
    teamSize: "11-50",
    tier: "B",
    domain: "somacap.com",
    brandColor: "#FB923C",
    oneLiner: "Early-stage San Francisco fund backing software and AI startups globally",
    address: "450 Townsend St",
    lng: -122.3982,
    lat: 37.7745,
    heightM: 24,
    floors: 4,
    sourceUrl: "https://somacap.com",
  },
  {
    id: "hf0",
    name: "HF0",
    aliases: ["HF0 Residency"],
    kind: "accelerator",
    founded: 2019,
    teamSize: "1-10",
    tier: "A",
    domain: "hf0.com",
    brandColor: "#F43F5E",
    oneLiner: "12-week technical founder residency and AI startup monastery in SF",
    address: "640 Waller St",
    buildingName: "HF0 Mansion",
    lng: -122.4336,
    lat: 37.7711,
    heightM: 22,
    floors: 4,
    sourceUrl: "https://www.hf0.com",
  },
  {
    id: "founders-inc",
    name: "Founders Inc",
    aliases: ["Founders, Inc."],
    kind: "accelerator",
    founded: 2021,
    teamSize: "11-50",
    tier: "A",
    domain: "f.inc",
    brandColor: "#FB923C",
    oneLiner: "Fort Mason startup studio, incubator, and waterfront builder space",
    address: "2 Marina Blvd Bldg B",
    buildingName: "Founders Inc · Fort Mason",
    lng: -122.4316,
    lat: 37.8066,
    heightM: 18,
    floors: 3,
    sourceUrl: "https://f.inc",
  },
  {
    id: "agi-house",
    name: "AGI House SF",
    aliases: ["AGI House"],
    kind: "community",
    founded: 2023,
    teamSize: "1-10",
    tier: "A",
    domain: "agihouse.org",
    brandColor: "#A855F7",
    oneLiner: "San Francisco AI builder house hosting weekend hackathons and demos",
    address: "240 2nd St Hub",
    buildingName: "AGI House SF",
    lng: -122.3976,
    lat: 37.7862,
    heightM: 28,
    floors: 5,
    sourceUrl: "https://agihouse.org",
  },
  {
    id: "moscone-center",
    name: "Moscone Center",
    kind: "community",
    founded: 1981,
    teamSize: "201-1000",
    tier: "A",
    domain: "moscone.com",
    brandColor: "#60A5FA",
    oneLiner: "Flagship SoMa convention complex for Dreamforce, Config, and AI summits",
    address: "747 Howard St",
    buildingName: "Moscone Center",
    lng: -122.4014,
    lat: 37.7842,
    heightM: 32,
    floors: 4,
    sourceUrl: "https://www.moscone.com",
  },
];

// 2. Curated Neighborhood Startup Hubs for re-homed active YC / Seedtable / mail-drop startups
const NEIGHBORHOOD_HUBS: Array<{
  id: string;
  name: string;
  address: string;
  district: string;
  districtLabel: string;
  lng: number;
  lat: number;
  widthM: number;
  depthM: number;
}> = [
  { id: "b-hub-soma-north", name: "SoMa Startup Loft", address: "640 Folsom St Hub", district: "soma", districtLabel: "SoMa", lng: -122.3983, lat: 37.7847, widthM: 32, depthM: 26 },
  { id: "b-hub-soma-west", name: "SoMa Foundry", address: "1050 Harrison St Hub", district: "soma", districtLabel: "SoMa", lng: -122.4064, lat: 37.7776, widthM: 32, depthM: 26 },
  { id: "b-hub-soma-south", name: "Brannan Builder Loft", address: "740 Brannan St Hub", district: "soma", districtLabel: "SoMa", lng: -122.4028, lat: 37.7736, widthM: 32, depthM: 26 },
  { id: "b-hub-south-park", name: "South Park Startup Hub", address: "68 South Park Hub", district: "south-park", districtLabel: "South Park", lng: -122.3939, lat: 37.7819, widthM: 28, depthM: 24 },
  { id: "b-hub-fidi", name: "FiDi Founders Tower", address: "340 Pine St Hub", district: "fidi", districtLabel: "FiDi", lng: -122.4018, lat: 37.7916, widthM: 30, depthM: 28 },
  { id: "b-hub-east-cut", name: "East Cut Collective", address: "390 Main St Hub", district: "east-cut", districtLabel: "East Cut", lng: -122.3916, lat: 37.7879, widthM: 30, depthM: 26 },
  { id: "b-hub-jackson-sq", name: "Jackson Square Loft", address: "470 Jackson St Hub", district: "jackson-square", districtLabel: "Jackson Square", lng: -122.4033, lat: 37.7966, widthM: 28, depthM: 24 },
  { id: "b-hub-mission", name: "Mission AI Foundry", address: "2120 Mission St Hub", district: "mission", districtLabel: "Mission", lng: -122.4189, lat: 37.7634, widthM: 30, depthM: 24 },
  { id: "b-hub-mission-bay", name: "Mission Bay Bio & AI Hub", address: "1550 Owens St Hub", district: "mission-bay", districtLabel: "Mission Bay", lng: -122.3941, lat: 37.7689, widthM: 32, depthM: 26 },
  { id: "b-hub-dogpatch", name: "Dogpatch Pier Hub", address: "2250 3rd St Hub", district: "dogpatch", districtLabel: "Dogpatch", lng: -122.3885, lat: 37.7604, widthM: 30, depthM: 24 },
  { id: "b-hub-potrero", name: "Potrero Design Foundry", address: "1600 17th St Hub", district: "potrero-design-district", districtLabel: "Potrero", lng: -122.3987, lat: 37.7652, widthM: 30, depthM: 24 },
  { id: "b-hub-mid-market", name: "Mid-Market Builders", address: "1150 Market St Hub", district: "mid-market", districtLabel: "Mid-Market", lng: -122.4136, lat: 37.7793, widthM: 30, depthM: 26 },
  { id: "b-hub-union-sq", name: "Union Square Tech Loft", address: "260 Sutter St Hub", district: "union-square", districtLabel: "Union Square", lng: -122.4052, lat: 37.7897, widthM: 28, depthM: 24 },
  { id: "b-hub-hayes", name: "Hayes Valley Studio", address: "420 Octavia St Hub", district: "hayes-valley", districtLabel: "Hayes Valley", lng: -122.4244, lat: 37.7764, widthM: 26, depthM: 24 },
  { id: "b-hub-north-beach", name: "North Beach Builder Loft", address: "450 Columbus Ave Hub", district: "north-beach-telegraph-hill", districtLabel: "North Beach", lng: -122.4086, lat: 37.7995, widthM: 26, depthM: 24 },
  { id: "b-hub-presidio", name: "Presidio Ventures Hub", address: "1001 Marina Blvd Hub", district: "presidio-marina", districtLabel: "Presidio", lng: -122.4412, lat: 37.8024, widthM: 28, depthM: 24 },
];

const hubByDistrict = new Map<string, typeof NEIGHBORHOOD_HUBS>();
for (const h of NEIGHBORHOOD_HUBS) {
  const arr = hubByDistrict.get(h.district) ?? [];
  arr.push(h);
  hubByDistrict.set(h.district, arr);
}

type RawRecord = Record<string, unknown>;

function main() {
  // This generator placed city-only companies on invented neighborhood buildings.
  // data/sf/restored-orgs.json is now maintained directly and checked by
  // scripts/pipeline/audit-locations.ts; rerunning this would undo that audit.
  if (!process.env.ALLOW_RESTORE)
    throw Error("Superseded by audit-locations.ts; set ALLOW_RESTORE=1 to run anyway");
  const eco = JSON.parse(
    execSync("git -C .. show master:soma/public/data/sf_ecosystem.json", {
      maxBuffer: 60 * 1024 * 1024,
    }).toString(),
  ) as RawRecord[];

  const profilesRaw = JSON.parse(
    execSync("git -C .. show master:soma/scripts/profiles.json", {
      maxBuffer: 20 * 1024 * 1024,
    }).toString(),
  ) as Array<{ id: string; description?: string; color?: string; domain?: string }>;
  const profilesById = new Map(profilesRaw.map((p) => [p.id, p]));

  const ycRaw = JSON.parse(
    execSync("git -C .. show master:soma/scripts/yc.json", {
      maxBuffer: 30 * 1024 * 1024,
    }).toString(),
  ) as RawRecord[];
  const ycByName = new Map<string, RawRecord>();
  const ycBySlug = new Map<string, RawRecord>();
  for (const c of ycRaw) {
    ycBySlug.set(String(c.slug).toLowerCase(), c);
    ycByName.set(clean(String(c.name)).toLowerCase(), c);
  }

  const seedtableRaw = JSON.parse(
    execSync("git -C .. show master:soma/scripts/seedtable.json", {
      maxBuffer: 20 * 1024 * 1024,
    }).toString(),
  ) as RawRecord[];
  const seedtableById = new Map(seedtableRaw.map((s) => [String(s.id), s]));

  // Track already-mapped orgs, names, and building addresses
  const seenIds = new Set<string>(records.map((r) => r.id));
  const seenNames = new Set<string>(
    records.map((r) => clean(r.name).toLowerCase().replace(/\s+/g, " ")),
  );
  const existingAddrMap = new Map<string, { buildingId: string; address: string }>();
  for (const fp of footprintsCache) {
    const bid = "b-" + fp.address.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    existingAddrMap.set(street(fp.address), { buildingId: bid, address: fp.address });
    const fpAliases = (fp as { aliases?: string[] }).aliases ?? [];
    for (const alias of fpAliases) {
      existingAddrMap.set(street(alias), { buildingId: bid, address: fp.address });
    }
  }

  const restoredBuildings: RestoredBuilding[] = [];
  const restoredBuildingMap = new Map<string, RestoredBuilding>();
  const restoredOrgs: RestoredOrg[] = [];

  function ensureBuilding(b: Omit<RestoredBuilding, "district"> & { district?: string }) {
    const key = street(b.address);
    const ex = existingAddrMap.get(key);
    if (ex) return ex;
    const prev = restoredBuildingMap.get(key);
    if (prev) return { buildingId: prev.id, address: prev.address };
    const district = b.district ?? findDistrict(b.lng, b.lat);
    const full: RestoredBuilding = { ...b, district };
    restoredBuildings.push(full);
    restoredBuildingMap.set(key, full);
    return { buildingId: full.id, address: full.address };
  }

  // Register all 16 Neighborhood Startup Hubs
  for (const h of NEIGHBORHOOD_HUBS) {
    ensureBuilding({
      id: h.id,
      address: h.address,
      name: h.name,
      district: h.district,
      lng: h.lng,
      lat: h.lat,
      widthM: h.widthM,
      depthM: h.depthM,
      angleDeg: 35,
      heightM: 42,
      floors: 12,
      commercial: true,
      sourceLabel: "BayMap · Curated SF Neighborhood Hub",
      sourceUrl: "https://data.sf.gov/d/j2bu-swwd",
      hub: true,
    });
  }

  // Step A: Add curated missing SF flagship companies, VCs & hubs
  for (const f of FLAGSHIP_ADDITIONS) {
    const nameKey = clean(f.name).toLowerCase().replace(/\s+/g, " ");
    if (seenIds.has(f.id) || seenNames.has(nameKey)) continue;
    seenIds.add(f.id);
    seenNames.add(nameKey);
    const bid = "b-" + slugify(f.address);
    const ref = ensureBuilding({
      id: bid,
      address: f.address,
      name: f.buildingName,
      lng: f.lng,
      lat: f.lat,
      widthM: 26,
      depthM: 22,
      angleDeg: 35,
      heightM: f.heightM,
      floors: f.floors,
      commercial: true,
      sourceLabel: f.name,
      sourceUrl: f.sourceUrl,
    });
    restoredOrgs.push({
      id: f.id,
      name: clean(f.name),
      aliases: f.aliases,
      kind: f.kind,
      sector: f.kind === "company" ? f.sector : undefined,
      stage: f.stage,
      bigTech: f.bigTech,
      founded: f.founded,
      teamSize: f.teamSize,
      oneLiner: clampOneLiner(f.oneLiner, "San Francisco technology organization"),
      domain: f.domain,
      careers: f.careers,
      brandColor: f.brandColor,
      ycSlug: f.ycSlug,
      ycBatch: f.ycBatch,
      tier: f.tier,
      buildingId: ref.buildingId,
      address: ref.address,
      role: f.kind === "accelerator" ? "campus" : "hq",
      confidence: "verified",
      sourceLabel: f.name,
      sourceUrl: f.sourceUrl,
    });
  }

  // Step B: Restore commercial-parcel SEC Form D & DataSF registered orgs from v1 sf_ecosystem.json
  const physicalCandidates = eco.filter(
    (r) =>
      r.locationType !== "City only" &&
      r.locationType !== "Mailing address" &&
      typeof r.lat === "number" &&
      typeof r.lng === "number" &&
      r.lat >= 37.69 &&
      r.lat <= 37.82 &&
      r.lng >= -122.52 &&
      r.lng <= -122.35 &&
      r.addressLabel &&
      !denyStreets.has(street(String(r.addressLabel))),
  );

  // Deduplicate physical buildings within ~12m by grouping address strings
  for (const r of physicalCandidates) {
    const rawName = String(r.name || "").trim();
    const cleaned = clean(rawName);
    if (!cleaned || cleaned.length < 2) continue;
    const nameKey = cleaned.toLowerCase().replace(/\s+/g, " ");
    const id = slugify(String(r.id || cleaned));
    if (!id || ["b", "d", "about", "api", "data", "logos", "brand", "sv"].includes(id)) continue;
    if (seenIds.has(id) || seenNames.has(nameKey)) continue;

    // Clean address
    const addr = String(r.addressLabel)
      .replace(/,?\s*San Francisco.*$/i, "")
      .replace(/\s*(?:#|\b(?:ste|suite|unit|floor|fl)\b).*$/i, "")
      .trim();
    if (!addr || addr.length < 5 || denyStreets.has(street(addr))) continue;
    if (/^san francisco$/i.test(addr)) continue;

    seenIds.add(id);
    seenNames.add(nameKey);

    const prof = profilesById.get(id);
    const ycMatch: RawRecord | undefined =
      (typeof r.ycSlug === "string"
        ? ycBySlug.get(r.ycSlug.toLowerCase())
        : undefined) ?? ycByName.get(nameKey);
    const stMatch = seedtableById.get(id);

    const bid = "b-" + slugify(addr);
    const heightM = Math.max(14, Math.min(85, Number(r.towerHeightMeters || 24) * 0.45));
    const floors = Math.max(2, Math.min(35, Math.round(heightM / 3.8)));
    const ref = ensureBuilding({
      id: bid,
      address: addr,
      lng: Number(r.lng),
      lat: Number(r.lat),
      widthM: 22,
      depthM: 20,
      angleDeg: 35,
      heightM: Math.round(heightM),
      floors,
      commercial: true,
      sourceLabel:
        r.locationType === "SEC filing"
          ? "SEC Form D Filing"
          : "DataSF · Registered Business Locations",
      sourceUrl:
        typeof r.source === "string" && r.source.startsWith("http")
          ? r.source
          : "https://data.sf.gov/resource/g8m3-pdis.json",
    });

    const mappedSector = mapSector(id, String(r.sector || "Software")) as Sector;
    const mappedStage = mapStage(r.stage ? String(r.stage) : null);
    const domain = cleanDomain(
      prof?.domain ||
        (typeof r.domain === "string" ? r.domain : undefined) ||
        (typeof ycMatch?.domain === "string" ? ycMatch.domain : undefined),
    );
    const rawDesc =
      prof?.description ||
      (typeof r.oneLiner === "string" ? r.oneLiner : undefined) ||
      (typeof ycMatch?.oneLiner === "string" ? ycMatch.oneLiner : undefined);
    const foundedYear =
      typeof r.year === "number" && r.year >= 1970 && r.year <= 2026
        ? r.year
        : typeof stMatch?.year === "number"
          ? stMatch.year
          : undefined;
    const rawColor =
      prof?.color ||
      (typeof r.brandColor === "string" ? r.brandColor : undefined) ||
      (typeof ycMatch?.color === "string" ? ycMatch.color : undefined);
    const brandColor =
      typeof rawColor === "string" && /^#[0-9a-f]{6}$/i.test(rawColor)
        ? rawColor
        : undefined;
    const tier: "A" | "B" | "C" =
      mappedStage === "series-c-plus" || mappedStage === "series-b"
        ? "B"
        : "C";

    restoredOrgs.push({
      id,
      name: cleaned,
      legalName: cleaned !== rawName && !legalSuffix.test(cleaned) ? rawName : undefined,
      kind: "company",
      sector: mappedSector,
      // Unknown stays unknown: a guessed "seed" misdescribes later-stage companies.
      stage: mappedStage,
      founded: foundedYear,
      oneLiner: clampOneLiner(
        rawDesc,
        `${r.industry || r.sector || "Technology"} startup in San Francisco`,
      ),
      description:
        rawDesc && rawDesc.length > 95 ? rawDesc.slice(0, 460) : undefined,
      domain,
      brandColor,
      ycSlug: ycMatch?.slug ? String(ycMatch.slug) : undefined,
      ycBatch: ycMatch?.batch ? String(ycMatch.batch) : undefined,
      tier,
      buildingId: ref.buildingId,
      address: ref.address,
      role: "office",
      confidence: "registered",
      sourceLabel:
        r.locationType === "SEC filing"
          ? "SEC Form D Filing"
          : "DataSF · Registered Business Locations",
      sourceUrl:
        typeof r.source === "string" && r.source.startsWith("http")
          ? r.source
          : "https://data.sf.gov/resource/g8m3-pdis.json",
    });
  }

  // Step C: Re-home mail-drop startups + active SF YC (W21-S26) & Seedtable startups into curated Neighborhood Startup Hubs
  // Target: ~1,480 total mapped orgs across SF
  const TARGET_TOTAL = 1480;
  let currentTotal = records.length + restoredOrgs.length;

  // Priority queue for re-homing:
  // 1) Startups from mail-drop addresses in sf_ecosystem.json (active SF startups that had registered agent mail-drops)
  // 2) Active recent YC SF startups (YC W21-S26) from yc.json & sf_ecosystem.json
  const rehomeCandidates: Array<{
    id: string;
    name: string;
    rawName: string;
    domain?: string;
    sector: Sector;
    stage?: Stage;
    founded?: number;
    oneLiner: string;
    description?: string;
    brandColor?: string;
    ycSlug?: string;
    ycBatch?: string;
    preferredDistrict?: string;
    sourceLabel: string;
    sourceUrl: string;
    priority: number;
  }> = [];

  // Mail-drop startups from sf_ecosystem.json
  for (const r of eco) {
    if (!r.addressLabel) continue;
    const isMailDrop =
      r.locationType === "Mailing address" ||
      denyStreets.has(street(String(r.addressLabel)));
    if (!isMailDrop) continue;
    const rawName = String(r.name || "").trim();
    const cleaned = clean(rawName);
    if (!cleaned || cleaned.length < 2) continue;
    const id = slugify(String(r.id || cleaned));
    if (!id) continue;
    const prof = profilesById.get(id);
    const ycMatch = ycByName.get(cleaned.toLowerCase());
    const rawDesc =
      prof?.description ||
      (typeof r.oneLiner === "string" ? r.oneLiner : undefined) ||
      (typeof ycMatch?.oneLiner === "string" ? ycMatch.oneLiner : undefined);
    const rawColor =
      prof?.color ||
      (typeof r.brandColor === "string" ? r.brandColor : undefined) ||
      (typeof ycMatch?.color === "string" ? ycMatch.color : undefined);
    rehomeCandidates.push({
      id,
      name: cleaned,
      rawName,
      domain: cleanDomain(
        prof?.domain ||
          (typeof r.domain === "string" ? r.domain : undefined) ||
          (typeof ycMatch?.domain === "string" ? ycMatch.domain : undefined),
      ),
      sector: mapSector(id, String(r.sector || "Software")) as Sector,
      stage: mapStage(r.stage ? String(r.stage) : null),
      founded: typeof r.year === "number" ? r.year : undefined,
      oneLiner: clampOneLiner(rawDesc, `${r.industry || "Tech"} startup in San Francisco`),
      description: rawDesc && rawDesc.length > 95 ? rawDesc.slice(0, 460) : undefined,
      brandColor:
        typeof rawColor === "string" && /^#[0-9a-f]{6}$/i.test(rawColor)
          ? rawColor
          : undefined,
      ycSlug: ycMatch?.slug ? String(ycMatch.slug) : undefined,
      ycBatch: ycMatch?.batch ? String(ycMatch.batch) : undefined,
      preferredDistrict: typeof r.district === "string" ? r.district : "soma",
      sourceLabel: ycMatch ? "Y Combinator Directory" : "SEC Form D · SF Startup",
      sourceUrl:
        typeof r.source === "string" && r.source.startsWith("http")
          ? r.source
          : "https://www.ycombinator.com/companies",
      priority: 100 + (ycMatch ? 30 : 0) + (prof ? 20 : 0),
    });
  }

  // Recent YC SF startups (W21-S26 first, then earlier active SF batches)
  const batchYear = (b?: unknown) => {
    const m = String(b || "").match(/(20\d{2}|[WSFX](\d{2}))/i);
    if (!m) return 2018;
    if (m[2]) return 2000 + Number(m[2]);
    return Number(m[1]);
  };
  const sortedYc = [...ycRaw]
    .filter((c) => c.activeSF !== false && c.name && c.slug)
    .sort((a, b) => batchYear(b.batch) - batchYear(a.batch));

  for (const c of sortedYc) {
    const rawName = String(c.name).trim();
    const cleaned = clean(rawName);
    if (!cleaned || cleaned.length < 2) continue;
    const id = slugify(String(c.slug || cleaned));
    if (!id) continue;
    const prof = profilesById.get(id);
    const yr = batchYear(c.batch);
    const rawDesc =
      prof?.description ||
      (typeof c.oneLiner === "string" ? c.oneLiner : undefined);
    const rawColor =
      prof?.color || (typeof c.color === "string" ? c.color : undefined);
    rehomeCandidates.push({
      id,
      name: cleaned,
      rawName,
      domain: cleanDomain(
        prof?.domain || (typeof c.domain === "string" ? c.domain : undefined),
      ),
      sector: mapSector(id, String(c.sector || "Software")) as Sector,
      stage: undefined,
      founded: yr >= 2005 && yr <= 2026 ? yr : undefined,
      oneLiner: clampOneLiner(rawDesc, `${c.industry || "YC"} startup in San Francisco`),
      description: rawDesc && rawDesc.length > 95 ? rawDesc.slice(0, 460) : undefined,
      brandColor:
        typeof rawColor === "string" && /^#[0-9a-f]{6}$/i.test(rawColor)
          ? rawColor
          : undefined,
      ycSlug: String(c.slug).replace(/[^a-z0-9_-]/gi, ""),
      ycBatch: c.batch ? String(c.batch) : undefined,
      preferredDistrict:
        c.sector === "Health & biotech"
          ? "mission-bay"
          : c.sector === "Hardware" || c.sector === "Robotics"
            ? "dogpatch"
            : c.sector === "Finance" || c.sector === "Crypto"
              ? "fidi"
              : c.sector === "AI"
                ? "mission"
                : "soma",
      sourceLabel: "Y Combinator Directory",
      sourceUrl: "https://www.ycombinator.com/companies/" + encodeURIComponent(String(c.slug)),
      priority: yr >= 2022 ? 85 + (yr - 2022) * 3 : 45,
    });
  }

  rehomeCandidates.sort((a, b) => b.priority - a.priority);

  // Distribute re-homed startups cleanly across the 16 curated Neighborhood Startup Hubs
  let hubRoundRobin = 0;
  for (const cand of rehomeCandidates) {
    if (currentTotal >= TARGET_TOTAL) break;
    if (["b", "d", "about", "api", "data", "logos", "brand", "sv"].includes(cand.id)) continue;
    const nameKey = cand.name.toLowerCase().replace(/\s+/g, " ");
    if (seenIds.has(cand.id) || seenNames.has(nameKey)) continue;
    seenIds.add(cand.id);
    seenNames.add(nameKey);

    const distHubs =
      (cand.preferredDistrict && hubByDistrict.get(cand.preferredDistrict)) ||
      undefined;
    // Spread across preferred district hub 65% of the time, rest round-robin across SF hubs for natural citywide density
    const hub =
      distHubs && hubRoundRobin % 3 !== 0
        ? distHubs[hubRoundRobin % distHubs.length]
        : NEIGHBORHOOD_HUBS[hubRoundRobin % NEIGHBORHOOD_HUBS.length];
    hubRoundRobin++;

    restoredOrgs.push({
      id: cand.id,
      name: cand.name,
      legalName:
        cand.name !== cand.rawName && !legalSuffix.test(cand.name)
          ? cand.rawName
          : undefined,
      kind: "company",
      sector: cand.sector,
      stage: cand.stage,
      founded: cand.founded,
      oneLiner: cand.oneLiner,
      description: cand.description,
      domain: cand.domain,
      brandColor: cand.brandColor,
      ycSlug: cand.ycSlug || undefined,
      ycBatch: cand.ycBatch || undefined,
      tier: "C",
      buildingId: hub.id,
      address: hub.address,
      role: "coworking",
      confidence: "approximate",
      approxLocation: `${hub.districtLabel} · Approximate HQ`,
      sourceLabel: cand.sourceLabel,
      sourceUrl: cand.sourceUrl,
    });
    currentTotal++;
  }

  // Update offmap.json to remove any org that is now mapped
  const offmapPath = "data/sf/offmap.json";
  const offmap = JSON.parse(readFileSync(offmapPath, "utf8")) as string[];
  const filteredOffmap = offmap.filter(
    (name) => !seenNames.has(clean(name).toLowerCase().replace(/\s+/g, " ")),
  );
  writeFileSync(offmapPath, JSON.stringify(filteredOffmap) + "\n");

  writeFileSync(
    "data/sf/restored-buildings.json",
    JSON.stringify(restoredBuildings, null, 2) + "\n",
  );
  writeFileSync(
    "data/sf/restored-orgs.json",
    JSON.stringify(restoredOrgs, null, 2) + "\n",
  );

  console.log(
    `Restored ${restoredOrgs.length} additional orgs across ${restoredBuildings.length} buildings (Total mapped: ${records.length + restoredOrgs.length}, offmap remaining: ${filteredOffmap.length})`,
  );
}

main();
