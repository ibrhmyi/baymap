import { expect, test } from "vitest";
import { closeUps } from "../src/lib/closeUps";
import type { GeoBuilder } from "../src/lib/landmarks3d";

// The group in landmarks3d.ts that loads this list, west, north, east, south.
const [WEST, NORTH, EAST, SOUTH] = [-122.516, 37.812, -122.38, 37.753];

test("every street-level model has a box the camera can find", () => {
  const plain = { merc: (lng: number, lat: number, z: number) => [lng, lat, z] } as unknown as GeoBuilder;
  const list = closeUps(plain, (_, models) => models);
  expect(list.length).toBeGreaterThan(40);
  for (const { min, max } of list as unknown as { min: number[]; max: number[] }[]) {
    const box = `${min} to ${max}`;
    expect(min[0], box).toBeLessThan(max[0]);
    expect(min[1], box).toBeGreaterThan(max[1]);
    expect(max[2], box).toBeGreaterThan(0);
    expect(min[0] >= WEST && min[1] <= NORTH && max[0] <= EAST && max[1] >= SOUTH, `${box} lies in the group's box`).toBe(true);
  }
});
