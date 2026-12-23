import type { Box, Paint, RGB } from "./officeDetail";
import { lantern } from "./marketDetail";
import { SECOND, windowBays } from "./officeFronts";

// Fee Munson Ebert's 235 Second Street. The old warehouse has a single
// glazed top floor. Two glass floors cap the new wing above the arcade.
// https://www.birminghamdevelopmentllc.com/235secondstreet
// https://architizer.com/projects/235-2nd-street/
export const blendedBrick: RGB = [0.89, 0.49, 0.29];
const sandstone: RGB = [0.84, 0.78, 0.68];
const patina: RGB = [0.11, 0.19, 0.18];
const bronze: RGB = [0.41, 0.31, 0.21];
const copper: RGB = [0.65, 0.39, 0.19];
const steel: RGB = [0.67, 0.7, 0.72];

// Segmental arches above the double-height loggia. The soffits continue
// behind the piers to meet the recessed glass and its line of downlights.
function arcade(
  box: Box,
  paint: Paint,
  span: number,
  ground: number,
  top: number,
) {
  const pitch = span / 3;
  const spring = top - 1.48;
  const opening = pitch - 0.96;
  for (let k = 0; k <= 3; k++) {
    const u = pitch * k;
    box(u, 0, 1.06, 1.19, ground, ground + 1.13, sandstone);
    box(u, 0, 0.96, 1.08, ground + 1.13, top, blendedBrick);
    if (k === 3) break;
    const center = u + pitch / 2;
    function arch(step: number, v: number, flat = false) {
      const t = step / 16;
      const rise = 0.86 * (1 - (2 * t - 1) ** 2);
      return box.point(
        center + opening * (t - 0.5),
        v,
        flat ? top : spring + rise,
      );
    }
    for (let j = 0; j < 16; j++) {
      const a = arch(j, 0.54);
      const b = arch(j + 1, 0.54);
      const c = arch(j + 1, 0.54, true);
      const d = arch(j, 0.54, true);
      for (const p of [a, b, c, c, d, a]) paint(p, blendedBrick, 0.8);
      const e = arch(j, -0.54);
      const f = arch(j + 1, -0.54);
      for (const p of [a, b, f, f, e, a]) paint(p, sandstone, 0.92);
    }
    box(center, -2.18, pitch, 3.3, top - 0.35, top, sandstone);
    for (const side of [-1, 1])
      box(center + side, -1.72, 0.33, 0.33, top - 0.59, top - 0.35, lantern);
  }
  box(span / 2, 0, span + 1.35, 1.42, top - 0.33, top, bronze);
}

function sculpture(box: Box, paint: Paint, u: number, v: number, base: number) {
  for (let row = 0; row < 11; row++) {
    const radius = 0.19 + 0.44 * Math.exp(-((row - 3) ** 2) / 8);
    const count = Math.round((2 * Math.PI * radius) / 0.29);
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + row * 0.38;
      const x = u + Math.cos(a) * radius + row * 0.036;
      const y = v + Math.sin(a) * radius;
      const z = base + 0.17 + row * 0.235;
      function point(side: number, band: number) {
        const angle = (side * Math.PI) / 3;
        const r = band === 0 || band === 3 ? 0 : 0.158;
        return box.point(
          x + r * Math.cos(angle),
          y + r * Math.sin(angle),
          z + 0.175 * Math.sin((band * Math.PI) / 3 - Math.PI / 2),
        );
      }
      for (let side = 0; side < 6; side++) {
        for (let band = 0; band < 3; band++) {
          const start = point(side, band),
            end = point(side + 1, band);
          const top = point(side, band + 1),
            next = point(side + 1, band + 1);
          const shade = [0.44, 0.23, 1.25][band] + 0.2 * Math.cos(side + a);
          if (band > 0)
            for (const p of [start, end, next]) paint(p, steel, shade);
          if (band < 2)
            for (const p of [start, next, top]) paint(p, steel, shade);
        }
      }
    }
  }
}

function plaza(box: Box, paint: Paint, z: number, width: number) {
  const path = z + 0.54;
  for (let i = 0; i < 3; i++)
    box(
      width / 2,
      11.3 + 0.41 * i,
      width + 1.4,
      0.41,
      z - 0.3,
      path - 0.15 * (i + 1),
      sandstone,
    );
  const center = width / 2;
  box(center, 3.54, width + 1.4, 15.1, z - 0.41, path - 0.04, bronze);
  for (let row = 0; row < 10; row++) {
    const step = (width + 1.4) / 9;
    for (let i = 0; i < 9; i++)
      box(
        (i + 0.5) * step - 0.7,
        row * 1.51 - 3.255,
        step - 0.024,
        1.487,
        path - 0.04,
        path,
        (i + row) % 3 ? sandstone : [0.78, 0.72, 0.64],
      );
  }
  for (const u of [1.65, width - 3.2]) {
    box(u, 9.5, 2.65, 1.22, path, path + 0.25, bronze);
    box(u, 9.5, 2.82, 1.33, path + 0.25, path + 0.31, lantern);
    box(u, 9.5, 3, 1.5, path + 0.31, path + 0.56, sandstone);
  }
  // A small cluster of reflective steel spheres beside the entrance.
  box(3.04, 7.59, 1.9, 1.9, path, path + 0.49, sandstone);
  sculpture(box, paint, 3.04, 7.59, path + 0.49);
  // Steel cafe furniture with a clear path between the doors and street.
  for (const x of [center - 1.72, center + 1.86]) {
    for (const v of [2.4, 5.8]) {
      box(x, v, 0.13, 0.13, path, path + 0.74, steel);
      box(x, v, 0.83, 0.83, path + 0.74, path + 0.81, steel);
      for (const side of [-1, 1]) {
        const seat = x + side * 0.77;
        for (const leg of [-1, 1])
          box(seat, v + leg * 0.18, 0.08, 0.065, path, path + 0.44, steel);
        box(seat, v, 0.43, 0.48, path + 0.44, path + 0.51, steel);
        box(seat + side * 0.21, v, 0.06, 0.48, path + 0.48, path + 0.9, steel);
      }
    }
  }
  box(width, 5.4, 0.88, 8, path, path + 0.71, bronze);
  for (let i = 0; i < 40; i++) {
    const green = 0.34 + 0.09 * Math.cos(2.9 * i);
    const height = 1.93 + 0.12 * Math.sin(i);
    box(
      width,
      1.5 + 0.2 * i,
      0.76 + 0.08 * Math.sin(i * 5),
      0.21,
      path + 0.71,
      path + height,
      [0.21, green, 0.14],
    );
  }
  for (const v of [1.95, 5.1, 8.36])
    box(width + 0.45, v, 0.03, 0.27, path + 0.23, path + 0.34, lantern);
}

function atrium(
  box: Box,
  start: number,
  width: number,
  z: number,
  roof: number,
) {
  const mid = start + width / 2;
  // A luminous clerestory and deep metal overhang crown the stair hall.
  box(mid, -5.6, width, 11.9, roof, roof + 0.32, patina);
  box(mid, -5.6, width, 11.9, roof + 0.32, roof + 1.51, lantern);
  for (let i = 0; i <= 8; i++) {
    box(start + (i * width) / 8, 0.38, 0.11, 0.18, roof, roof + 1.51, patina);
    box(start + width, 0.35 - i * 1.49, 0.24, 0.1, roof, roof + 1.51, patina);
  }
  box(mid, -5.6, width + 3.64, 15.6, roof + 1.51, roof + 1.81, copper);
  box(mid, -5.6, width + 3.86, 15.8, roof + 1.81, roof + 1.95, bronze);
  const sheet: RGB = [0.35, 0.39, 0.4];
  const cap = roof + 2.01;
  box(mid, -5.6, width + 3.46, 15.39, roof + 1.95, cap, sheet);
  for (let i = 0; i <= 16; i++) {
    const seam = mid + (i / 16 - 0.5) * (width + 3.2);
    box(seam, -5.6, 0.062, 15.34, cap, cap + 0.07, steel);
  }
  // Continue the top lighting over the atrium. The central roof plant
  // sits behind the glazed strip, clear of the street-facing eaves.
  const ridge = mid - 2.9;
  box(ridge, -29, 6.6, 28, roof + 0.07, roof + 0.48, patina);
  for (let i = 0; i < 14; i++) {
    const depth = -16 - i * 2;
    for (const side of [-1, 1]) {
      const pane = ridge + side * 1.58;
      box(
        pane,
        depth,
        3.02,
        1.87,
        roof + 0.48,
        roof + 0.64,
        [0.34, 0.48, 0.56],
      );
      box(pane, depth + 0.93, 3.08, 0.095, roof + 0.64, roof + 0.82, steel);
    }
  }
  box(ridge, -29, 0.19, 28.1, roof + 0.48, roof + 0.89, steel);
  box(ridge, -63, 12.9, 28, roof + 0.07, roof + 1.7, patina);
  // Louvered screens around the roof plant, separated by maintenance aisles.
  for (const side of [-1, 1]) {
    const x = ridge + 7.6 * side;
    for (let i = 0; i < 9; i++)
      box(
        x,
        -63,
        0.16,
        28,
        roof + 0.1 + i * 0.27,
        roof + 0.29 + i * 0.27,
        sheet,
      );
    for (let i = 0; i <= 7; i++)
      box(x, -77 + i * 4, 0.23, 0.22, roof + 0.06, roof + 2.56, patina);
    for (const y of [-39, -28, -17]) {
      box(x, y, 1.15, 1.15, roof + 0.06, roof + 0.41, sheet);
      box(x, y, 0.92, 0.92, roof + 0.41, roof + 0.59, steel);
      box(x, y, 0.78, 0.78, roof + 0.59, roof + 0.62, patina);
    }
  }
  for (let i = 0; i < 6; i++) {
    const depth = -51.8 - i * 4.45;
    box(ridge, depth, 12.96, 4.22, roof + 1.7, roof + 1.88, steel);
    for (const side of [-1, 1]) {
      const unit = ridge + side * 3.22;
      box(unit, depth, 4.8, 3.3, roof + 1.88, roof + 2.48, bronze);
      for (let j = -4; j <= 4; j++)
        box(unit + j * 0.52, depth, 0.2, 3.25, roof + 2.48, roof + 2.58, steel);
    }
  }
  // Cascading bronze fountain under the street-facing panes.
  for (let step = 0; step < 8; step++) {
    const v = 1.83 - step * 0.19;
    const level = z + 0.21 + step * 0.14;
    box(mid, v, width - 0.8, 0.2, z, level, copper);
    box(mid, v + 0.086, width - 0.84, 0.06, level, level + 0.044, steel);
  }
}

export function secondFacade(
  box: Box,
  paint: Paint,
  edge: number,
  span: number,
  base: number,
  roof: number,
  upper: boolean,
  storey: number,
  pavement: number,
) {
  const front = edge === 4;
  const court = edge === 8;
  const lobby = edge === 7;
  const wing = court || edge === 11;
  const center = span / 2;
  if (span < 2) {
    box(center, 0, span + 0.12, 0.79, base, roof, patina);
    return;
  }
  const bays = windowBays(span, SECOND);
  const pitch = span / bays;
  const brickWidth = front ? span - pitch * 2 : span;
  const transition = upper ? roof - storey * (wing ? 2 : 1) : roof;
  const masonry = !lobby && (!court || upper);
  if (masonry) {
    for (let i = 0; i <= (front ? bays - 2 : bays); i++) {
      box(i * pitch, 0, 1.07, 1.07, base, transition, blendedBrick);
      if (!upper) box(i * pitch, 0, 1.14, 1.14, base, base + 1.04, sandstone);
    }
    for (let z = base; z < transition - 0.01; z += storey)
      box(brickWidth / 2, 0, brickWidth, 1.04, z, z + 0.9, blendedBrick);
    for (let z = base + storey; z <= transition + 0.01; z += storey)
      box(brickWidth / 2, 0, brickWidth, 1.04, z - 0.76, z, blendedBrick);
    if (upper)
      box(
        brickWidth / 2,
        0,
        brickWidth + 1.14,
        1.47,
        transition,
        transition + 0.28,
        bronze,
      );
  }
  for (let i = 0; i <= 3 * bays; i++)
    box((i * pitch) / 3, 0.29, 0.094, 0.16, base, roof, patina);
  for (let z = base; z < roof - 0.01; z += storey) {
    box(center, 0.27, span, 0.21, z + storey - 0.25, z + storey, patina);
    box(center, 0.28, span, 0.18, z + storey - 1.41, z + storey - 1.31, patina);
  }
  if (lobby && !upper) {
    // Bronze-framed pair of doors beneath the illuminated transom.
    const entry = 6.36;
    const sill = pavement + 0.54;
    // Backlit 235 address plate between the lobby transoms.
    box(entry, 0.51, 2.09, 0.16, sill + 3.16, sill + 4.05, patina);
    for (const [digit, offset] of [
      [2, -0.48],
      [3, 0],
      [5, 0.48],
    ]) {
      const u = entry + offset;
      for (const z of [3.32, 3.59, 3.86])
        box(u, 0.61, 0.32, 0.056, sill + z, sill + z + 0.06, lantern);
      box(
        u + (digit === 5 ? -0.13 : 0.13),
        0.61,
        0.06,
        0.056,
        sill + 3.65,
        sill + 3.86,
        lantern,
      );
      box(
        u + (digit === 2 ? -0.13 : 0.13),
        0.61,
        0.06,
        0.056,
        sill + 3.38,
        sill + 3.59,
        lantern,
      );
    }
    box(entry, 0.61, 4.45, 1.08, sill + 2.83, sill + 3.05, bronze);
    box(entry, 1.08, 4.38, 0.12, sill + 2.72, sill + 2.83, lantern);
    for (const post of [-1.65, 0, 1.65])
      box(entry + post, 0.44, 0.12, 0.19, sill, sill + 2.83, bronze);
    for (const side of [-1, 1]) {
      box(
        entry + side * 0.21,
        0.57,
        0.053,
        0.074,
        sill + 0.78,
        sill + 1.76,
        copper,
      );
      box(
        entry + side * 1.98,
        0.46,
        0.16,
        0.21,
        sill + 0.9,
        sill + 2.41,
        lantern,
      );
    }
  }
  if (upper) {
    box(center, 0, span + 0.45, 0.95, roof - 0.33, roof + 0.47, bronze);
    box(center, 0, span + 0.48, 1.13, roof + 0.47, roof + 0.62, patina);
    if (front) atrium(box, brickWidth, 2 * pitch, pavement, roof);
    if (court) {
      const ground = pavement;
      arcade(box, paint, span, ground, base);
      plaza(box, paint, ground, span);
    }
  }
}
