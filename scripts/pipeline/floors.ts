/**
 * Where a company sits in its building: given floors, a floor count, or the
 * whole building. A tenancy whose floors no source names is listed at the
 * building with no floors at all, and the site says the floor is not
 * confirmed. Those tenancies, and the ones kept off the map, are written to
 * data/sf/unfloored.json with the reason.
 *
 * In order, the first that applies:
 *   1. Floors from the company's own address (compile()).
 *   2. data/sf/floor-research.json: reported leases, with a source each.
 *      `gone` means the company has left the building; it is not listed.
 *      data/sf/held.json also keeps a tenancy off the map, with the reason.
 *   3. data/sf/registry-floors.json: the company's active DataSF registration.
 *   4. A one-storey building.
 *   5. The building's only tenant, when it is a campus or a low building.
 */
import { writeFileSync } from "node:fs";
import research from "../../data/sf/floor-research.json";
import registry from "../../data/sf/registry-floors.json";
import held from "../../data/sf/held.json";
import type { Building, Tenancy } from "../../src/lib/schema";
import type { RegistryFloor } from "./registry-floors";

type Research = {
  whole?: boolean;
  floors?: number[];
  count?: number;
  suite?: boolean;
  gone?: boolean;
  source: { label: string; url: string; snippet?: true };
};
/** When the research and registry files were last gathered. */
const CHECKED = "2026-12-21";
const studied = research as Record<string, Research>;
const registered = registry as Record<string, RegistryFloor>;
const heldBack = held as Record<string, string>;

/** The rest of a tenancy's fields stay as compile() made them. */
type Placed = Tenancy & { wholeBuilding?: boolean; floorCount?: number };

export function placeTenancies(
  tenancies: (Tenancy & { sourceBuildingId?: string })[],
  buildings: Building[],
) {
  const byId = new Map(buildings.map((b) => [b.id, b]));
  const placed: Placed[] = [];
  const unfloored: { orgId: string; buildingId: string; address: string; reason: string }[] = [];
  const keysOf = (t: (typeof tenancies)[number]) => [t.orgId + "@" + t.buildingId, t.orgId + "@" + t.sourceBuildingId];
  // A company held for a sourced sole tenant leaves that tenant the whole building.
  const outside = (t: (typeof tenancies)[number]) =>
    t.role === "former" || keysOf(t).some((k) => heldBack[k]?.endsWith("is sourced as the only tenant of this building"));
  const tenantsAt = new Map<string, number>();
  for (const t of tenancies)
    if (!outside(t)) tenantsAt.set(t.buildingId, (tenantsAt.get(t.buildingId) ?? 0) + 1);

  for (const t of tenancies) {
    const b = byId.get(t.buildingId);
    const keys = keysOf(t);
    const r = keys.map((k) => studied[k]).find(Boolean);
    const { sourceBuildingId: _, ...rest } = t;
    void _;
    if (r?.gone) {
      unfloored.push({ orgId: t.orgId, buildingId: t.buildingId, address: t.address, reason: "left: " + r.source.url });
      continue;
    }
    const hold = keys.map((k) => heldBack[k]).find(Boolean);
    if (hold) {
      unfloored.push({ orgId: t.orgId, buildingId: t.buildingId, address: t.address, reason: "held: " + hold });
      continue;
    }
    if (!b) continue;
    const evidence = (label: string, url: string) => ({ label, url, checkedAt: CHECKED });
    if (r) {
      const fits = (r.floors ?? []).filter((f) => f >= 1 && f <= b.floors);
      placed.push({
        ...rest,
        floors: r.whole ? [] : fits,
        floorsSource: r.suite ? "suite-heuristic" : "research",
        floorsEvidence: { ...r.source, checkedAt: CHECKED },
        ...(r.whole ? { wholeBuilding: true } : {}),
        ...(r.count && !fits.length ? { floorCount: Math.min(r.count, b.floors) } : {}),
      });
      continue;
    }
    if (t.floors.length || t.role === "former") {
      placed.push(rest);
      continue;
    }
    const g = keys.map((k) => registered[k]).find(Boolean);
    const datasf = (id: string) =>
      "https://data.sf.gov/resource/g8m3-pdis.json?uniqueid=" + encodeURIComponent(id);
    if (g && "floors" in g) {
      const fits = g.floors.filter((f) => f >= 1 && f <= b.floors);
      if (fits.length) {
        placed.push({
          ...rest,
          floors: fits,
          floorsSource: g.suite ? "suite-heuristic" : "registration",
          floorsEvidence: evidence("DataSF registration: " + g.full, datasf(g.registration)),
        });
        continue;
      }
    }
    const alone = (tenantsAt.get(t.buildingId) ?? 0) <= 1;
    if (b.floors <= 1 && !b.estimatedFloors) {
      placed.push({
        ...rest,
        floors: [1],
        floorsSource: "building",
        floorsEvidence: evidence("One-storey building (DataSF)", "https://data.sf.gov/d/ynuv-fyni"),
      });
      continue;
    }
    if (alone && ((g && "whole" in g && b.floors <= 8) || t.role === "campus")) {
      placed.push({
        ...rest,
        floors: [],
        wholeBuilding: true,
        floorsSource: g ? "registration" : "building",
        floorsEvidence: g
          ? evidence("Only active DataSF registration at the building", datasf(g.registration))
          : evidence("Campus building", t.source.url),
      });
      continue;
    }
    placed.push(rest);
    unfloored.push({ orgId: t.orgId, buildingId: t.buildingId, address: t.address, reason: "no floor in any source" });
  }
  writeFileSync(
    "data/sf/unfloored.json",
    JSON.stringify(unfloored.sort((a, b) => a.orgId.localeCompare(b.orgId)), null, 1) + "\n",
  );
  return placed;
}
