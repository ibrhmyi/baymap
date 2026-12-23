import type { Building, Org, Tenancy } from "./schema";
import { monumentHeight } from "./colors";
export const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
export type Point = [number, number];
type Viewpoints = {
  center: Point;
  // The clearest sightline comes first. Remaining angles are alternatives
  // for rotating the building away from towers on adjoining lots.
  viewAngles?: number[];
  viewPitch?: number;
  wideAngles?: number[];
  widePitch?: number;
  detailCenter?: Point;
};
export type Site = Building & Viewpoints & {
  tenants: Tenant[];
  former?: Tenant[];
  displayHeightM?: number;
};
export type Tenant = Tenancy & { org: Org };

// Keep historical links searchable without assigning old tenants a rooftop
// sign, floor, job count or place in the building's current directory.
export function tenancyAt(site: Pick<Site, "tenants" | "former">, orgId: string) {
  return site.tenants.find(t => t.orgId === orgId) ??
    site.former?.find(t => t.orgId === orgId);
}

export function officeAddress(t: Tenant) {
  return t.role === "former"
    ? "Former office · " + t.address
    : t.org.approxLocation || t.address;
}
export type District = {
  id: string;
  name: string;
  center: Point;
  zoom: number;
  bearing: number;
};
export type Selection =
  | { kind: "org"; id: string; buildingId?: string }
  | { kind: "district" | "building"; id: string };
type Area = GeoJSON.Polygon | GeoJSON.MultiPolygon;
export type Footprints = GeoJSON.FeatureCollection<
  Building["footprint"],
  Omit<Building, "footprint"> & Viewpoints
>;
export type Districts = GeoJSON.FeatureCollection<Area, District>;

export async function readData<T>(
  file: string,
  signal: AbortSignal,
): Promise<T> {
  const r = await fetch(base + "/data/sf/" + file, { signal });
  if (!r.ok) throw Error("Cannot load " + file);
  return r.json();
}
export async function loadCatalog(signal: AbortSignal) {
  const [{ orgs, tenancies }, footprints, districts, offmap] =
    await Promise.all([
      readData<{ orgs: Org[]; tenancies: Tenancy[] }>("orgs.json", signal),
      readData<Footprints>("buildings.geojson", signal),
      readData<Districts>("districts.geojson", signal),
      readData<string[]>("offmap.json", signal),
    ]);
  return buildCatalog(orgs, tenancies, footprints, districts, offmap);
}

export function buildCatalog(
  orgs: Org[],
  tenancies: Tenancy[],
  footprints: Footprints,
  districts: Districts,
  offmap: string[],
) {
  const organizations = new Map(orgs.map((o) => [o.id, o]));
  const sites: Site[] = footprints.features.map((f) => ({
    ...f.properties,
    footprint: f.geometry,
    tenants: [],
  }));
  const buildings = new Map(sites.map((b) => [b.id, b]));
  const offices = new Map<string, Site[]>();
  for (const t of tenancies) {
    const site = buildings.get(t.buildingId)!;
    const occupants = t.role === "former" ? (site.former ??= []) : site.tenants;
    occupants.push({ ...t, org: organizations.get(t.orgId)! });
    const list = offices.get(t.orgId) ?? [];
    if (t.primary) list.unshift(site);
    else list.push(site);
    offices.set(t.orgId, list);
  }
  for (const site of sites) {
    site.displayHeightM = monumentHeight(site);
  }
  return {
    orgs: orgs.sort((a, b) => a.name.localeCompare(b.name)),
    organizations,
    sites,
    buildings,
    offices,
    districts,
    offmap,
  };
}
export type Catalog = Awaited<ReturnType<typeof loadCatalog>>;
export function directory(
  data: Catalog,
  visible: Set<string> | undefined,
  inView: Set<string> | undefined,
  district?: string,
) {
  const rows: Tenant[] = [];
  for (const o of data.orgs) {
    if (visible && !visible.has(o.id)) continue;
    for (const site of data.offices.get(o.id) ?? []) {
      if (district ? site.district !== district : inView && !inView.has(site.id))
        continue;
      const tenant = site.tenants.find((t) => t.orgId === o.id);
      if (tenant) {
        rows.push(tenant);
        break;
      }
    }
  }
  return rows;
}

export function selectionFor(site: Site): Selection {
  const occupant = site.tenants.length === 1 ? site.tenants[0] : undefined;
  return occupant
    ? { kind: "org", id: occupant.orgId, buildingId: site.id }
    : { kind: "building", id: site.id };
}
export function selectedSites(data: Catalog, selection?: Selection) {
  if (selection?.kind === "org") {
    const sites = data.offices.get(selection.id) ?? [];
    const chosen = sites.find((b) => b.id === selection.buildingId);
    if (!chosen || chosen === sites[0]) return sites;
    return [chosen, ...sites.filter((b) => b !== chosen)];
  }
  if (selection?.kind === "building")
    return [data.buildings.get(selection.id)!];
  return [];
}
