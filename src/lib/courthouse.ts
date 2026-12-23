import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, band, facade, grow, shade } from "./masonry";
import { MAT_STONE } from "./materials";

/**
 * The James R. Browning United States Courthouse at Seventh and Mission, James
 * Knox Taylor, 1905, with an east wing of 1934. Known: white Sierra granite,
 * three storeys and an attic set back behind a balustrade, rows of arched
 * windows below and windows with pediments above, the main front on Seventh.
 * Outline from OpenStreetMap, height from the city's survey. Guessed: bays of
 * 4.7 m, the mouldings, the roof of the court.
 */
export const courthouse: typeof LANDMARK_BUILDERS = [["James R. Browning Courthouse", court]];

const granite: RGB = [0.55, 0.54, 0.51];
const outline: Point[] = [
  [-22.2, 107.3], [-21.1, 9], [-14.2, 9], [-14.2, 5.5], [1.3, 5.5], [1.3, 9], [23.9, 9], [23.9, 5.5], [39.3, 5.5], [39.3, 9], [46.2, 9], [46.2, 16],
  [63.9, 16], [63.4, 98.9], [46.7, 98.9], [46.7, 107.3], [39.7, 107.3], [39.7, 111.4], [23.8, 111.4], [23.8, 107.3], [1.7, 107.3], [1.7, 111.4], [-13.8, 111.4], [-13.8, 107.3],
];

function court(g: GeoBuilder) {
  const f = g.frame(-122.4107, 37.7795, 45), ring = grow(outline, 0.35), bay = 4.7;
  band(g, f, ring, 0.3, -2.5, 1, shade(granite, 0.8));
  facade(g, f, ring, [1, 7.6], bay, 1, { color: shade(granite, 0.94), wide: 0.5, tall: 0.84, arch: true, lit: 0.3 });
  // Deep joints run round the ground floor, as in the masonry of a palace.
  band(g, f, ring, 0.35, 7.6, 8.4, shade(granite, 1.1));
  facade(g, f, ring, [8.4, 14.2], bay, 1, { color: granite, wide: 0.36, tall: 0.62, lit: 0.22 });
  facade(g, f, ring, [14.2, 18.2], bay, 1, { color: granite, wide: 0.36, tall: 0.5, lit: 0.16 });
  const inner = grow(ring, -0.35);
  inner.forEach((a, i) => {
    const { wall, span } = along(g, f, a, inner[(i + 1) % inner.length]);
    if (span < bay * 0.7) return;
    const n = Math.round(span / bay), step = span / n;
    for (let k = 0; k < n; k++) {
      // Pediments, pointed and round in turn, over the tall windows.
      const x = (k + 0.5) * step, [w, z, y] = [step * 0.255, 13.25, -0.75], round = k % 2;
      const peak = (t: number) => z + 0.32 + (round ? 0.72 * Math.sqrt(Math.max(0, 1 - t * t)) : 0.95 * (1 - Math.abs(t)));
      g.box(wall, x, -0.44, w * 2, 0.66, z, z + 0.3, shade(granite, 1.12), MAT_STONE);
      const parts = round ? 6 : 2;
      for (let s = 0; s < parts; s++) {
        const [t, u] = [-1 + (2 * s) / parts, -1 + (2 * (s + 1)) / parts];
        g.panel(wall, [x + t * w, y + 0.03, z + 0.3], [x + u * w, y + 0.03, z + 0.3], [x + u * w, y + 0.03, peak(u)], [x + t * w, y + 0.03, peak(t)], shade(granite, 1.08), MAT_STONE);
        g.panel(wall, [x + t * w, y, peak(t)], [x + u * w, y, peak(u)], [x + u * w, -0.36, peak(u)], [x + t * w, -0.36, peak(t)], shade(granite, 1.2), MAT_STONE);
      }
      g.box(wall, x, -0.42, w * 1.95, 0.62, 9, 9.3, shade(granite, 1.1), MAT_STONE);
    }
  });
  band(g, f, ring, 0.3, 18.2, 19.2, shade(granite, 1.04));
  band(g, f, ring, 1.3, 19.2, 19.9, shade(granite, 1.16));
  // The balustrade: a rail on small piers, then the attic behind it.
  band(g, f, ring, 0.1, 19.9, 20.2, granite);
  const rail = grow(ring, -0.15);
  rail.forEach((a, i) => {
    const { wall, span } = along(g, f, a, rail[(i + 1) % rail.length]), n = Math.max(1, Math.round(span / 1.2));
    g.box(wall, span / 2, 0, span - 0.42, 0.42, 21.3, 21.6, shade(granite, 1.15), MAT_STONE);
    for (let k = 1; k < n; k++) g.box(wall, (k * span) / n, 0, k % 4 ? 0.36 : 0.8, 0.34, 20.2, 21.3, shade(granite, 1.05), MAT_STONE);
  });
  const attic = grow([[-19, 104.4], [-18, 12], [43, 12], [43, 19], [60.6, 19], [60.4, 95.6], [43.6, 95.6], [43.6, 104.4]], -0.6);
  facade(g, f, attic, [20.2, 23.2], 5.5, 1, { color: shade(granite, 0.92), wide: 0.5, tall: 0.5, lit: 0.1 });
  band(g, f, attic, 0.4, 23.2, 23.8, shade(granite, 0.86));
  // The court in the middle, roofed over in glass low down.
  g.box(f, 18.5, 59.8, 45, 53, 23.8, 24.5, shade(granite, 0.9), MAT_STONE, [0.17, 0.175, 0.18], MAT_STONE);
}
