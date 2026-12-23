import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_STEEL, MAT_STONE } from "./materials";

// Stations [along, across, elevation] in the adjacent suspension span's
// metre frame. Each cross section is shared by both adjoining panels.
export function viaduct(
  g: GeoBuilder,
  frame: LocalFrame,
  stations: Vec3[],
  halfWidth: number,
  steel: RGB,
  pierSpacing: number,
  golden = false,
  suspension?: [number, number],
) {
  const concrete: RGB = [0.54, 0.57, 0.62];
  const depth = golden ? 4.8 : 4.2;
  let distance = 0;
  const sections = stations.map(([x, y, z], i) => {
    const prev = stations[Math.max(0, i - 1)];
    const next = stations[Math.min(stations.length - 1, i + 1)];
    // At a splice with a straight suspension span the cross-section
    // must be perpendicular to its axis, even on a curved approach.
    const splice = y === 0 || suspension?.includes(x);
    const angle = splice ? 0 : Math.atan2(next[1] - prev[1], next[0] - prev[0]);
    distance += Math.hypot(x - prev[0], y - prev[1]);
    return {
      distance,
      at(offset: number, rise: number): Vec3 {
        return [x - offset * Math.sin(angle), y + offset * Math.cos(angle), z + rise];
      },
    };
  });
  let pier = pierSpacing / 2;
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i];
    const left = -halfWidth, right = halfWidth;
    g.roadway(frame, a.at(left, 0), b.at(left, 0), b.at(right, 0), a.at(right, 0),
      a.distance, b.distance, halfWidth, golden);
    g.panel(frame, a.at(right, -depth), b.at(right, -depth),
      b.at(left, -depth), a.at(left, -depth), steel, MAT_STEEL);
    for (const side of [-1, 1]) {
      const edge = side * halfWidth, inner = edge - side * 0.58;
      g.panel(frame, a.at(edge, -depth), b.at(edge, -depth),
        b.at(edge, 1), a.at(edge, 1), steel, MAT_STEEL);
      g.panel(frame, a.at(edge, 1), b.at(edge, 1),
        b.at(inner, 1), a.at(inner, 1), steel, MAT_STEEL);
      g.panel(frame, a.at(inner, 1), b.at(inner, 1),
        b.at(inner, 0), a.at(inner, 0), steel, MAT_STEEL);
    }
    while (pier < b.distance) {
      const t = (pier - a.distance) / (b.distance - a.distance);
      const [x, y, z] = stations[i - 1].map((v, k) => v + t * (stations[i][k] - v));
      const top = z - depth;
      if (top > 4 && (!suspension || x < suspension[0] || x > suspension[1])) {
        const [lng, lat] = g.lngLatAt(frame, x, y);
        const angle = Math.atan2(stations[i][1] - stations[i-1][1], stations[i][0] - stations[i-1][0]);
        const f = g.frame(lng, lat, (angle + Math.atan2(frame.sin, frame.cos)) * 180 / Math.PI);
        g.box(f, 0, 0, 5, halfWidth * 1.75, top - 2, top + 0.5, concrete, MAT_STONE);
        for (const side of [-1, 1])
          g.box(f, 0, side * halfWidth * 0.55, 4.2, 3.5, -1, top - 2, concrete, MAT_STONE);
      }
      pier += pierSpacing;
    }
  }
}
