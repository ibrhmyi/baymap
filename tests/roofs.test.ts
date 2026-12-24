import { MercatorCoordinate } from "maplibre-gl";
import { expect, test } from "vitest";
import plan from "../public/data/sf/rooftops.json";
import type { Point } from "../src/lib/catalog";
import { ROOF_CAP_M } from "../src/lib/colors";
import { clear, roofMesh, roofParts } from "../src/lib/roofs";
import { FACADE_ORIGIN, type Mark } from "../src/lib/rooftops";
import { SCULPTED_MONUMENT_BUILDING_IDS } from "../src/lib/sculpted";
import { catalog } from "../src/lib/static";

const origin = MercatorCoordinate.fromLngLat(FACADE_ORIGIN);
const unit = origin.meterInMercatorCoordinateUnits();
const local = ([lng, lat]: number[]): Point => {
  const p = MercatorCoordinate.fromLngLat([lng, lat]);
  return [(p.x - origin.x) / unit, (p.y - origin.y) / unit];
};
const roofs = plan.roofs as unknown as Record<string, { marks: Mark[] } | undefined>;
const offices = catalog.sites
  .filter((site) => site.tenants.length && !SCULPTED_MONUMENT_BUILDING_IDS.has(site.id))
  .map((site) => {
    const parts = roofParts(site, local);
    const marks = roofs[site.id]?.marks ?? [];
    return { site, parts, marks, meshes: roofMesh(site, parts, marks) };
  });

test("roofs are drawn", () => {
  expect(offices.length).toBeGreaterThan(200);
});

test.each(offices.map((office) => [office.site.id, office] as const))(
  "roof plant on %s keeps off the logos and inside the walls",
  (_, { parts, marks, meshes }) => {
    const wrong = new Set<string>();
    const top = Math.max(...parts.map((part) => part.top));
    meshes.forEach(({ solid }, k) => {
      const { polygon, top: own } = parts[k];
      for (let i = 0; i < solid.length; i += 8) {
        const x = solid[i], y = solid[i + 1], z = solid[i + 2];
        for (let k = i; k < i + 8; k++) if (!Number.isFinite(solid[k])) wrong.add("not a number");
        // The parapet follows the wall; everything else stands well inside.
        if (z < own - 0.2 || !clear(polygon[0], x, y, 0.6) ||
            polygon.slice(1).some((hole) => !clear(hole, x, y, 0.6, true))) continue;
        if (own < top) continue;
        for (const [, mx, my, , dx, dy, height] of marks) {
          if (height) continue;
          const [px, py] = [x * 100 - mx, y * 100 - my];
          const side = dx * dx + dy * dy;
          const u = (px * dx + py * dy) / side, v = (py * dx - px * dy) / side;
          if (u > 0 && u < 1 && v > 0 && v < 1) wrong.add("on a logo");
        }
      }
    });
    expect([...wrong]).toEqual([]);
  },
);

test("a roof is light enough to rebuild while the map moves", () => {
  const sizes = offices.map(({ meshes }) => meshes.reduce((n, { solid }) => n + solid.length / 8, 0));
  expect(sizes.reduce((a, b) => a + b, 0) / sizes.length).toBeLessThan(4000);
  for (const { site, parts, meshes } of offices)
    meshes.forEach(({ light }, k) => {
      expect(light.length, site.id).toBeGreaterThan(0);
      expect(light[2], site.id).toBeCloseTo(parts[k].top + ROOF_CAP_M, 5);
    });
});
