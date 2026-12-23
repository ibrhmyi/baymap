import { describe, expect, it } from "vitest";
import { catalog } from "../src/lib/static";
import { buildingAnchor } from "../src/lib/buildingAnchor";
import { inside } from "../src/lib/inside";
import { SCULPTED_MONUMENT_BUILDING_IDS } from "../src/lib/sculpted";

describe("buildingAnchor across all SF buildings", () => {
  it("places every extruded building's pin inside its footprint or tallest massing part", () => {
    const failures: string[] = [];
    for (const site of catalog.sites) {
      if (SCULPTED_MONUMENT_BUILDING_IDS.has(site.id)) continue;
      if (site.id === "b-345-california-st") continue;
      const anchor = buildingAnchor(site);
      if (site.massing && site.massing.length > 0) {
        const maxTop = Math.max(...site.massing.map((m) => Math.max(m.top, m.base + 3, 6)));
        const tallest = site.massing.filter((m) => Math.max(m.top, m.base + 3, 6) >= maxTop - 2);
        const onTallest = tallest.some((m) =>
          inside(anchor.pinCenter, { type: "Polygon", coordinates: m.polygon }),
        );
        if (!onTallest) failures.push(`${site.id}: pinCenter outside tallest massing part`);
        if (Math.abs(anchor.pinHeight - maxTop) > 5) {
          failures.push(`${site.id}: pinHeight ${anchor.pinHeight} far from maxTop ${maxTop}`);
        }
      } else {
        if (!inside(anchor.pinCenter, site.footprint)) {
          failures.push(`${site.id}: pinCenter outside footprint`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("aligns key sculpted and massed towers to their true roof heights", () => {
    const f181 = buildingAnchor(catalog.buildings.get("b-181-fremont-st")!);
    // 181 Fremont roof is 213.4 m, crown screen 214..227 m (spire 244.4 m is corner-only).
    expect(f181.pinHeight).toBeGreaterThanOrEqual(214);
    expect(f181.pinHeight).toBeLessThanOrEqual(227);

    const sfmoma = buildingAnchor(catalog.buildings.get("b-151-3rd-st")!);
    expect(sfmoma.pinHeight).toBeGreaterThan(55);

    const market1455 = buildingAnchor(catalog.buildings.get("b-1455-market-st")!);
    expect(market1455.orbitHeight).toBeCloseTo(96, 0);
    expect(market1455.pinHeight).toBeGreaterThanOrEqual(96);
    expect(market1455.pinHeight).toBeLessThanOrEqual(100);
  });

  it("keeps courtyard and flatiron pins centered near the building instead of drifting to corners", () => {
    const cosLat = Math.cos((37.785 * Math.PI) / 180);
    const distM = (a: [number, number], b: [number, number]) =>
      Math.hypot((a[0] - b[0]) * 111320 * cosLat, (a[1] - b[1]) * 110540);
    for (const id of [
      "b-303-2nd-st",
      "b-760-market-st",
      "b-685-market-st",
      "b-140-new-montgomery-st",
      "b-601-townsend-st",
    ]) {
      const site = catalog.buildings.get(id)!;
      const anchor = buildingAnchor(site);
      expect(distM(anchor.pinCenter, anchor.orbitCenter)).toBeLessThan(18);
    }
  });
});
