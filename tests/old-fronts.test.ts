import { MercatorCoordinate } from "maplibre-gl";
import { expect, test } from "vitest";
import plan from "../public/data/sf/rooftops.json";
import type { Point } from "../src/lib/catalog";
import { DRESSED } from "../src/lib/character";
import { ROOF_CAP_M } from "../src/lib/colors";
import { designs } from "../src/lib/oldDesigns";
import { frontMesh, Kit } from "../src/lib/oldFronts";
import { roofParts } from "../src/lib/roofs";
import { FACADE_ORIGIN, type Mark } from "../src/lib/rooftops";
import { catalog } from "../src/lib/static";

const origin = MercatorCoordinate.fromLngLat(FACADE_ORIGIN);
const unit = origin.meterInMercatorCoordinateUnits();
const local = ([lng, lat]: number[]): Point => {
  const p = MercatorCoordinate.fromLngLat([lng, lat]);
  return [(p.x - origin.x) / unit, (p.y - origin.y) / unit];
};
const roofs = plan.roofs as unknown as Record<string, { marks: Mark[] } | undefined>;

test("every dressed building is on the map and has a design", () => {
  expect(Object.keys(designs).sort()).toEqual([...DRESSED].sort());
  for (const id of DRESSED) expect(catalog.buildings.get(id), id).toBeTruthy();
});

test.each([...DRESSED])("the fronts of %s stay by their walls and off the logos", (id) => {
  const site = catalog.buildings.get(id)!;
  const parts = roofParts(site, local);
  const top = Math.max(...parts.map((part) => part.top));
  const ring = parts.find((part) => part.top === top)!.polygon[0];
  const apart = (x: number, y: number) => {
    let least = Infinity;
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1], dx = ring[i][0] - ax, dy = ring[i][1] - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      least = Math.min(least, (ax + t * dx - x) ** 2 + (ay + t * dy - y) ** 2);
    }
    return Math.sqrt(least);
  };
  // A tower may stand anywhere on its roof.
  const over = (x: number, y: number) => {
    let inside = false;
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1], [bx, by] = ring[i];
      if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) inside = !inside;
    }
    return inside;
  };
  for (const open of [false, true]) {
    const mesh = frontMesh(site, local, open);
    expect(mesh.every(Number.isFinite), id).toBe(true);
    expect(mesh.length / 8, id).toBeLessThan(75_000);
    let far = 0, low = 0;
    const covering: number[] = [];
    const logos = (roofs[id]?.marks ?? []).filter((mark) => !mark[6]);
    // A storey repeats the plan of the one below: measure each place once.
    const seen = new Map<number, Set<number>>();
    for (let i = 0; i < mesh.length; i += 8) {
      const x = mesh[i], y = mesh[i + 1], z = mesh[i + 2];
      const column = seen.get(x) ?? new Set();
      if (!column.size) seen.set(x, column);
      if (!column.has(y) && (z < top - 0.1 || !over(x, y))) {
        column.add(y);
        far = Math.max(far, apart(x, y));
      }
      low = Math.min(low, z);
      if (z < top + ROOF_CAP_M) continue;
      for (const [slot, ox, oy, , dx, dy] of logos) {
        const size = dx * dx + dy * dy, px = x * 100 - ox, py = y * 100 - oy;
        const u = (px * dx + py * dy) / size, v = (-px * dy + py * dx) / size;
        if (u > 0 && u < 1 && v > 0 && v < 1) covering.push(slot);
      }
    }
    expect(low, id).toBeGreaterThan(-1.6);
    expect(covering, id).toEqual([]);
    expect(far, id).toBeLessThan(8);
  }
});

test("a deep doorway stays in front of the ordinary wall, in order", () => {
  const square = (out: number): Point[] => [[-out, -out], [20 + out, -out], [20 + out, 20 + out], [-out, 20 + out], [-out, -out]];
  // A lower part of the building stands 0.2 m further out.
  const kit = new Kit(square(0), 12, 3, false, [square(0), square(0.2)]);
  const stone = { hex: 0xffffff, skin: "stone" as const }, [front] = kit.fronts;
  const depth = (draw: () => void) => {
    kit.out.length = 0;
    draw();
    const depths = [];
    for (let i = 0; i < kit.out.length; i += 8)
      depths.push((kit.out[i] - front.a[0]) * front.n[0] + (kit.out[i + 1] - front.a[1]) * front.n[1]);
    return depths;
  };
  const sash = { cols: 2, rows: 2, shop: true };
  const glass = depth(() => front.glaze({ u: 2, w: 3, lo: 0, hi: 3, back: -0.5, sash }));
  const frame = depth(() => front.block(2, 5, 3, 3.2, -0.6, -0.35, stone));
  const wall = depth(() => front.wall(0, 4, 0.4, stone, [{ u: 2, w: 3, lo: 0, hi: 3, back: -0.9, sash }]));
  expect(Math.min(...glass, ...frame, ...wall)).toBeGreaterThan(0.205);
  expect(Math.max(...frame)).toBeGreaterThan(Math.max(...glass) + 0.01);
  expect(Math.max(...wall)).toBeCloseTo(0.4);
  // What stands on the roof keeps its place.
  expect(Math.min(...depth(() => front.parapet(0.3, 12, 13.5, 0.5, stone, stone)))).toBeLessThan(-0.2);
});
