import {
  selectedSites,
  type Catalog,
  type Selection,
  type Site,
} from "./catalog";
import type { Org } from "./schema";
export const sectors = {
  "ai-labs": "AI Labs",
  "ai-apps": "AI Apps",
  "dev-infra": "Dev & Infra",
  enterprise: "Enterprise",
  "fintech-crypto": "Fintech & Crypto",
  "health-bio": "Health & Bio",
  "robotics-hardware": "Robotics & Hardware",
  security: "Security",
  "consumer-media": "Consumer & Media",
  "climate-energy": "Climate & Energy",
};
export const stages = {
  "pre-seed": "Pre-seed",
  seed: "Seed",
  "series-a": "Series A",
  "series-b": "Series B",
  "series-c-plus": "Series C+",
  public: "Public",
  acquired: "Acquired",
};
// "Series C+" undersells a company worth tens of billions; past $10B a
// private company reads as late-stage.
export function stageOf(o: Pick<Org, "stage" | "valuation">) {
  if (!o.stage) return undefined;
  const value = o.valuation?.match(/\$([\d.]+)\s*([BT])/);
  const billions = value ? +value[1] * (value[2] === "T" ? 1000 : 1) : 0;
  return o.stage === "series-c-plus" && billions >= 10
    ? "Late-stage private"
    : stages[o.stage];
}
export function category(o: Org) {
  return o.sector
    ? sectors[o.sector]
    : o.kind[0].toUpperCase() + o.kind.slice(1);
}
export function path(s?: Selection) {
  if (!s) return "/";
  if (s.kind === "building") return "/b/" + s.id.slice(2) + "/";
  if (s.kind === "org" && s.buildingId)
    return "/" + s.id + "/?office=" + s.buildingId.slice(2);
  return "/" + (s.kind === "district" ? "d/" : "") + s.id + "/";
}
/** What an address made by path() selects: undefined for home, null if unknown. */
export function selectionAt(data: Catalog, url: Pick<URL, "pathname" | "search">) {
  const [, first, second] = url.pathname.split("/");
  if (!first) return;
  const office = new URLSearchParams(url.search).get("office");
  const s: Selection =
    first === "b"
      ? { kind: "building", id: "b-" + second }
      : first === "d"
        ? { kind: "district", id: second }
        : { kind: "org", id: first, buildingId: office ? "b-" + office : undefined };
  const known =
    s.kind === "building"
      ? data.buildings.has(s.id)
      : s.kind === "district"
        ? districtName(data, s.id)
        : data.offices.has(s.id);
  return known ? s : null;
}
export function districtName(data: Catalog, id: string) {
  return data.districts.features.find((d) => d.properties.id === id)?.properties
    .name;
}
export function details(data: Catalog, s: Selection) {
  const [site, ...others] = selectedSites(data, s);
  const district = s.kind === "district" ? s.id : site?.district;
  const org = s.kind === "org" ? data.organizations.get(s.id) : undefined;
  return {
    selection: s,
    org,
    district: districtName(data, district),
    site: site && summary(site),
    other: others.map((b) => ({ id: b.id, address: b.addresses[0] })),
    title:
      org?.name ??
      site?.name ??
      site?.addresses[0] ??
      districtName(data, district) ??
      "",
  };
}
function summary({
  id,
  name,
  addresses,
  floors,
  estimatedFloors,
  heightM,
  tenants,
  former,
  landmark,
  heightSource,
}: Site) {
  return {
    id,
    name,
    addresses,
    floors,
    estimatedFloors,
    heightM,
    tenants,
    former,
    landmark,
    heightSource,
  };
}
export type Details = ReturnType<typeof details>;
export type BuildingSummary = ReturnType<typeof summary>;
/** The floors a tenant fills: its own list, or every floor of a building it takes whole. */
export function occupied(t: Site["tenants"][number], floors: number) {
  return t.wholeBuilding
    ? Array.from({ length: floors }, (_, i) => i + 1)
    : t.floors;
}

/** What a profile says where no source names a company's floors. */
export const UNCONFIRMED = "Floor not confirmed";

/**
 * "Floor 4", "Floors 9–15", "Floors 3, 7", "Entire building". When the source
 * says how many floors but not which, "9 of 41 floors", or "9 floors" where
 * the building's own count is an estimate.
 */
export function floorLabel(
  t: Site["tenants"][number],
  site?: Pick<Site, "floors" | "estimatedFloors">,
) {
  if (t.wholeBuilding) return "Entire building";
  if (!t.floors.length) {
    if (!t.floorCount) return "";
    if (site && !site.estimatedFloors && site.floors > t.floorCount)
      return t.floorCount + " of " + site.floors + " floors";
    return t.floorCount === 1 ? "One floor" : t.floorCount + " floors";
  }
  const sorted = [...t.floors].sort((a, b) => a - b);
  const runs: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    runs.push(j - i >= 2 ? sorted[i] + "–" + sorted[j] : sorted.slice(i, j + 1).join(", "));
    i = j + 1;
  }
  // Many separate runs read as a count and a span, not a list.
  if (runs.length > 2)
    return sorted.length + " floors, " + sorted[0] + "–" + sorted[sorted.length - 1];
  return (
    (t.floorsSource === "suite-heuristic" ? "~" : "") +
    (t.floors.length === 1 ? "Floor " : "Floors ") +
    runs.join(", ")
  );
}
