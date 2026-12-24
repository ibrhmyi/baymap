import { expect, test } from "vitest";
import { carveBody, carveParts, carveWalls, DECK, notches } from "../src/lib/carve";
import { facadeGrid } from "../src/lib/colors";
import { remains } from "../src/lib/curves";
import { FACADE_ORIGIN } from "../src/lib/rooftops";
import { catalog } from "../src/lib/static";

const M = 111_195;
const flat = ([lng, lat]: number[]) => [lng / 360, -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)];
const origin = flat(FACADE_ORIGIN);
const metres = 2 * Math.PI * 6371008.8 * Math.cos((FACADE_ORIGIN[1] * Math.PI) / 180);

for (const [id, cuts] of Object.entries(notches)) {
  const site = catalog.sites.find((s) => s.id === id)!;
  const parts = site.massing!;

  test(`${id}: its notches are whole storeys`, () => {
    for (const [, , , , low, high] of cuts)
      for (const z of [low, high]) expect((z / facadeGrid(site).storey) % 1).toBeCloseTo(0, 5);
    expect(cuts.reduce((n, [, , , , low, high]) => n + (high - low) / DECK, 0)).toBeCloseTo(14, 5);
  });

  test(`${id}: every notch comes out of the body`, () => {
    const area = (ring: number[][]) => Math.abs(ring.slice(1).reduce((n, [x, y], i) =>
      n + (ring[i][0] - ring[0][0]) * (y - ring[0][1]) - (x - ring[0][0]) * (ring[i][1] - ring[0][1]), 0) / 2) * M * M * Math.cos((37.79 * Math.PI) / 180);
    const volume = (features: GeoJSON.Feature[]) => features.reduce((n, { geometry, properties }) =>
      n + area((geometry as GeoJSON.Polygon).coordinates[0]) * (properties!.topM - properties!.baseM), 0);
    const whole = parts.map(({ polygon, base, top }): GeoJSON.Feature => ({
      type: "Feature", geometry: { type: "Polygon", coordinates: polygon }, properties: { id, role: "mass", baseM: base, topM: top },
    }));
    const gone = cuts.reduce((n, [, , before, after, low, high]) => n + before * after * (high - low), 0);
    const cut = whole.flatMap(carveBody);
    expect((volume(whole) - volume(cut)) / gone).toBeCloseTo(1, 1);
    expect(cut).toHaveLength(whole.length + 2 * cuts.length);
  });

  test(`${id}: and out of the opened office, whose windows stay where they were`, () => {
    const [lng, lat] = parts[0].polygon[0][0], k = M * Math.cos((lat * Math.PI) / 180);
    const local = (p: number[]) => [(p[0] - lng) * k, (p[1] - lat) * M];
    const slices = carveParts(id, parts);
    expect(slices.filter((slice) => !slice.open)).toHaveLength(parts.length);
    for (const { polygon, whole } of slices) {
      const [outer, uncut] = [polygon[0].map(local), whole![0].map(local)];
      const runs = remains(uncut, outer);
      const inside = runs.filter((run) => !run).length;
      expect(inside).toBe(outer.length === uncut.length ? 0 : outer.length - uncut.length);
    }
  });

  test(`${id}: and out of the walls`, () => {
    const verts: number[] = [], bays: number[] = [];
    for (const strip of [Infinity, 0.06])
      for (const { polygon, base, top } of parts) {
        const ring = polygon[0].map((p) => flat(p).map((v, k) => v - origin[k]));
        for (let i = 1; i < ring.length; i++) {
          const [a, b] = [ring[i - 1], ring[i]], high = Math.min(top, strip);
          for (const [p, far, z] of [[a, 0, base], [b, 1, base], [b, 1, high], [b, 1, high], [a, 0, high], [a, 0, base]] as const) {
            verts.push(p[0], p[1], z / metres, far * 5, z, 43, i);
            bays.push(0, 5);
          }
        }
      }
    const mesh = { grid: new Float32Array(verts), meta: new Float32Array(bays), metres };
    const area = () => {
      let sum = 0;
      for (let v = 0; v < mesh.grid.length / 7; v += 6) {
        const at = (k: number) => [0, 1, 2].map((j) => mesh.grid[7 * (v + k) + j] * metres);
        const [a, b, , , c] = [0, 1, 2, 3, 4].map(at);
        sum += Math.hypot(b[0] - a[0], b[1] - a[1]) * (c[2] - a[2]);
        // The storeys painted on it stay where they were.
        if (c[2] > a[2]) expect(mesh.grid[7 * (v + 4) + 4]).toBeCloseTo(c[2], 2);
      }
      return sum;
    };
    const strips = verts.length / 7 / 6 / 2;
    const before = area();
    carveWalls(mesh, 0, verts.length / 7, cuts);
    const gone = cuts.reduce((n, [, , back, on, low, high]) => n + (back + on) * (high - low), 0);
    expect((before - area()) / gone).toBeCloseTo(1, 1);
    expect(strips).toBeGreaterThan(8);
    // Loading the walls again leaves them as they are.
    const once = mesh.grid.slice();
    carveWalls(mesh, 0, verts.length / 7, cuts);
    expect(mesh.grid).toEqual(once);
  });
}
