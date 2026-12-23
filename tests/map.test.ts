import { expect, test } from "vitest";
import { budget, orgPriority } from "../src/lib/priority";
import { slabs } from "../src/lib/xray";
import {
  selectedSites,
  selectionFor,
  type Site,
  type Catalog,
} from "../src/lib/catalog";
import { compile } from "../scripts/pipeline/04-validate";
const { orgs, buildings, tenancies } = compile();

test("semantic label budgets and priority", () => {
  for (const [z, desktop, mobile] of [
    [12.5, 10, 5],
    [13.5, 14, 7],
    [14.5, 18, 9],
    [15.85, 26, 12],
  ]) {
    expect(budget(z, false)).toBe(desktop);
    expect(budget(z, true)).toBe(mobile);
  }
  const org = orgs.find((o) => o.id === "anthropic")!;
  const score120 = orgPriority(
    org,
    {
      status: "hiring",
      orgId: org.id,
      checkedAt: "2026-12-18T00:00:00Z",
      sfRoles: 120,
    },
    true,
  );
  const score526 = orgPriority(
    org,
    {
      status: "hiring",
      orgId: org.id,
      checkedAt: "2026-12-18T00:00:00Z",
      sfRoles: 526,
    },
    true,
  );
  expect(score526).toBeGreaterThan(score120);
});
test("slabs keep reported or inferred floors separate from unlocated tenants", () => {
  const b = buildings.find((b) => b.id === "b-303-2nd-st")!;
  const site: Site = {
    ...b,
    center: [-122.395, 37.785],
    tenants: tenancies
      .filter((t) => t.buildingId === b.id)
      .map((t) => ({ ...t, org: orgs.find((o) => o.id === t.orgId)! })),
  };
  const { features } = slabs([site], "reddit");
  expect(features.every((f) => f.geometry === b.footprintInset)).toBe(true);
  expect(
    features
      .filter((f) => f.properties?.tenants.length)
      .map((f) => f.properties?.floor),
  ).toEqual([5, 8]);
  expect(features[4].properties?.color).toBe("#ffffff");
  expect(features[7].properties?.base).toBeCloseTo(
    (7 * b.heightM) / b.floors + 0.3,
  );
  expect(features[7].properties?.top).toBeCloseTo(
    (8 * b.heightM) / b.floors - 0.3,
  );
});

test("campus selection keeps the clicked address first without changing the primary office", () => {
  const offices = tenancies
    .filter((t) => t.orgId === "ucsf")
    .map((t) => ({
      ...buildings.find((b) => b.id === t.buildingId)!,
      tenants: [{ ...t, org: orgs.find((o) => o.id === t.orgId)! }],
      center: [0, 0] as [number, number],
    }));
  const data = { offices: new Map([["ucsf", offices]]) } as Catalog;
  const selection = selectionFor(offices[1]);
  expect(selectedSites(data, selection).map((s) => s.addresses[0])).toEqual([
    "513 Parnassus Ave",
    "600 16th St",
  ]);
  expect(selectedSites(data, { kind: "org", id: "ucsf" })[0]).toBe(offices[0]);
});
