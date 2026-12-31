import { expect, test } from "vitest";
import { volume, widen } from "../src/lib/spotlight";

const square = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
// An L with its elbow at (4, 4).
const ell = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 10 }, { x: 0, y: 10 }];

/** Six times the signed volume of a closed mesh; wrong if a face is missing or turned. */
function room(mesh: number[]) {
  let sum = 0;
  for (let i = 0; i < mesh.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = mesh.slice(i, i + 9);
    sum += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return sum / 6;
}

test("a widened plan keeps its corners, whichever way it was drawn", () => {
  for (const ring of [square, [...square].reverse()]) {
    const xs = widen(ring, 1).map((p) => p.x), ys = widen(ring, 1).map((p) => p.y);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([-1, 11]);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([-1, 11]);
  }
  expect(widen(ell, 1)).toContainEqual({ x: 5, y: 5 });
});

test("the light's volume is closed and faces out, on a hollow plan too", () => {
  expect(room(volume(square, -2, 8))).toBeCloseTo(1000);
  expect(room(volume(ell, 0, 10))).toBeCloseTo(640);
  // Moved away from the origin, only a closed mesh keeps its volume.
  expect(room(volume(ell.map((p) => ({ x: p.x + 500, y: p.y - 300 })), 40, 50))).toBeCloseTo(640);
});
