import { BATTERY_WORKS, windowBays } from "./officeFronts";
import type { RGB, Box, Paint } from "./officeDetail";

const concrete: RGB = [0.88, 0.83, 0.74];
const limestone: RGB = [0.98, 0.95, 0.86];
const iron: RGB = [0.17, 0.2, 0.24];
const steel: RGB = [0.53, 0.59, 0.64];
const warm: RGB = [1, 0.81, 0.54];

// 888 Brannan, Gensler elevations A9.0–A9.1. Two bracketed corner
// towers frame the entry, above which the old factory sash continues.
// https://commissions.sfplanning.org/cpcpackets/2011.0583BU.pdf
function portal(box: Box, u: number, width: number, base: number, top: number) {
  box(u, 0.99, width, 2.3, top - 0.28, top, steel);
  box(u, 2.12, width, 0.09, top - 0.32, top - 0.25, warm);
  for (const offset of [-0.49, -0.16, 0.16, 0.49]) {
    const x = u + width * offset;
    box(x, 1.72, 0.63, 0.7, base, top - 0.28, concrete);
    box(x, 1.72, 0.92, 0.94, top - 0.61, top - 0.35, limestone);
    box(x, 2.11, 0.12, 0.08, base + 2.15, base + 2.63, warm);
  }
}

// 651 Brannan, SF Planning's eight-bay survey and outer balconies.
// https://sfplanninggis.org/docs/DPRForms/3785009.pdf
function balcony(box: Box, u: number, width: number, z: number) {
  box(u, 0.72, width, 1.8, z - 0.25, z, concrete);
  box(u, 1.58, width, 0.1, z + 0.98, z + 1.07, steel);
  for (let k = -6; k <= 6; k++)
    box(u + (k * width) / 13, 1.58, 0.055, 0.065, z, z + 0.98, iron);
  for (const side of [-1, 1])
    box(u + side * (width / 2 - 0.21), 0.84, 0.47, 1.76, z, z + 4.5, concrete);
}

export function brannanFacade(
  id: string,
  box: Box,
  span: number,
  base: number,
  roof: number,
  floors: number,
  front: boolean,
) {
  const battery = id === BATTERY_WORKS;
  const bays = windowBays(span, id);
  const width = span / bays;
  const rise = (roof - base) / floors;
  const middle = span / 2;
  box(middle, 0, span, 0.95, roof - 0.43, roof + 0.82, concrete);
  box(middle, 0, span, 1.4, roof + 0.82, roof + 1, limestone);
  if (span < 3) {
    box(middle, 0, span, 1, base, roof - 0.43, concrete);
    return;
  }
  for (let k = 0; k <= bays; k++) {
    const u = k * width;
    box(u, 0, 0.94, 1.22, base, roof - 0.43, concrete);
    box(u, 0.48, 1.1, 0.53, roof - 0.54, roof - 0.25, limestone);
    if (k === bays) break;
    const center = u + width / 2;
    const end = k === 0 || k === bays - 1;
    if (front && end) {
      const crown = battery ? 1.83 : 1.32;
      box(center, 0, width, 0.92, roof + 1, roof + crown, concrete);
      box(
        center,
        0,
        width + 0.3,
        1.26,
        roof + crown,
        roof + crown + 0.16,
        limestone,
      );
      for (let bracket = -2; bracket <= 2; bracket++)
        box(
          center + bracket * 0.85,
          0.63,
          0.21,
          0.31,
          roof + 0.39,
          roof + 0.82,
          limestone,
        );
    }
    for (let floor = 1; floor < floors; floor++) {
      const z = base + floor * rise;
      if (front && end && !battery) {
        balcony(box, center, width, z);
        continue;
      }
      box(
        center,
        0,
        width - 0.92,
        0.64,
        z - 0.65,
        z + 0.33,
        battery ? iron : concrete,
      );
      box(
        center,
        0,
        width - 0.84,
        0.83,
        z + 0.33,
        z + 0.45,
        battery ? steel : limestone,
      );
      if (battery) {
        const panel = (width - 1.16) / 3;
        for (const j of [-1, 0, 1]) {
          const x = center + j * panel;
          box(x, 0.34, panel - 0.09, 0.09, z - 0.55, z + 0.22, steel);
          box(
            x,
            0.4,
            panel - 0.24,
            0.07,
            z - 0.46,
            z + 0.13,
            [0.32, 0.34, 0.38],
          );
        }
      } else {
        box(center, 0, width - 0.89, 0.35, z + 2.96, z + 3.11, limestone);
      }
    }
    if (!front || Math.abs(center - middle) > width * 1.6)
      box(center, 0, width - 0.91, 0.84, base, base + 0.84, concrete);
  }
  box(middle, 0, span, 1.46, base + rise - 0.39, base + rise - 0.21, limestone);
  if (front)
    portal(box, middle, width * (battery ? 3 : 4), base, base + rise - 0.43);
}

// Sloping, divided skylight with a warm clerestory under the glass.
function skylight(
  box: Box,
  paint: Paint,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  lift: number,
) {
  box(x, y, width + 0.42, depth + 0.42, z, z + 0.42, iron);
  box(x, y, width, depth, z + 0.42, z + 0.78, warm);
  const lanes = Math.ceil(depth / 1.6);
  const rows = Math.ceil(width / 4);
  const point = (u: number, v: number, h = 0) =>
    box.point(
      x + u,
      y + v,
      z + 0.78 + lift * (1 - (2 * Math.abs(u)) / width) + h,
    );
  function panel(
    u: number,
    v: number,
    w: number,
    d: number,
    h: number,
    color: RGB,
  ) {
    const a = point(u, v, h),
      b = point(u + w, v, h);
    const c = point(u + w, v + d, h),
      e = point(u, v + d, h);
    for (const p of [a, b, c, c, e, a]) paint(p, color);
  }
  for (const sign of [-1, 1]) {
    const w = (sign * width) / 2;
    const d = depth / lanes;
    const tint: RGB = sign < 0 ? [0.36, 0.57, 0.72] : [0.57, 0.72, 0.83];
    for (let i = 0; i < lanes; i++) {
      const v = i * d - depth / 2;
      panel(0, v, w, d, 0, i % 5 === 0 ? [0.82, 0.76, 0.63] : tint);
      panel(0, v, w, 0.11, 0.045, iron);
    }
    for (let j = 1; j <= rows; j++) {
      const u = (j * w) / rows;
      panel(u - sign * 0.09, -depth / 2, sign * 0.09, depth, 0.063, steel);
    }
    const v = (sign * depth) / 2;
    for (const p of [point(-width / 2, v), point(0, v), point(width / 2, v)])
      paint(p, steel);
    panel(0, depth / 2 - 0.11, w, 0.11, 0.045, iron);
  }
  box(x, y, 0.26, depth + 0.26, z + lift + 0.72, z + lift + 0.91, steel);
}

// Coordinates in metres from the left corner as seen from Brannan.
// The 888 atrium, eight smaller lights, lift and cooling plant follow
// the Level 05 plan (Gensler A2.5). 651 has a smaller central stair void.
export function brannanRoof(id: string, box: Box, roof: number, paint: Paint) {
  const battery = id === BATTERY_WORKS;
  const z = roof + 0.065;
  if (battery) {
    skylight(box, paint, 39, -39, z, 29.6, 29.6, 2.21);
    for (let i = 0; i < 4; i++)
      for (const v of [-9, -15])
        skylight(box, paint, 33.4 + i * 11.85, v, z, 4.75, 4.75, 0.61);
    box(9, -44, 7.45, 7.45, z, z + 9.6, concrete);
    for (const h of [7.9, 9.6])
      box(9, -44, 7.98, 7.98, z + h, z + h + 0.26, limestone);
  } else {
    skylight(box, paint, 21, -39, z, 11, 14, 1.8);
    box(33, -61, 8, 11, z, z + 3.05, concrete);
    box(33, -61, 8.4, 11.4, z + 3.05, z + 3.21, steel);
  }
  for (const v of [-28, -33, -38]) {
    box(9, v, 7.8, 4.83, z, z + 2.11, steel);
    box(9, v, 7.46, 4.56, z + 2.11, z + 2.23, iron);
    for (let i = -5; i <= 5; i++)
      box(9 + i * 0.64, v, 0.28, 4.53, z + 2.23, z + 2.32, steel);
  }
}
