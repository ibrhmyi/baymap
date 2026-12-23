import type { Box, Paint, RGB, Vertex } from "./officeDetail";
import { PHELAN, windowBays } from "./officeFronts";

const cream: RGB = [0.98, 0.9, 0.75];
const ivory: RGB = [1, 0.97, 0.88];
export const buffBrick: RGB = [0.79, 0.58, 0.4];
const granite: RGB = [0.73, 0.71, 0.68];
const bronze: RGB = [0.25, 0.21, 0.18];
const lead: RGB = [0.33, 0.36, 0.4];
export const lantern: RGB = [1, 0.78, 0.47];
const light: RGB = [1, 0.8, 0.51];

// Stone arch with a recessed soffit. Vary the projection and tone of
// each voussoir so the joints remain visible under diffuse lighting.
function arch(box: Box, paint: Paint, x: number, z: number, radius: number, depth: number) {
  const count = 15;
  const width = radius * 0.21;
  const face = (a: Vertex, b: Vertex, c: Vertex, d: Vertex, shade: number) => {
    for (const point of [a, b, c, c, d, a]) paint(point, ivory, shade);
  };
  for (let i = 0; i < count; i++) {
    const key = i === 7;
    const r = radius + width * (key ? 1.38 : 1);
    const front = depth + (key ? 0.14 : 0.02 * (i % 2));
    function stone(index: number, radial: number, v: number) {
      const angle = Math.PI * index / count;
      return box.point(x + radial * Math.cos(angle), v, z + radial * Math.sin(angle));
    }
    const a = stone(i, radius, front);
    const b = stone(i, r, front);
    const c = stone(i + 1, r, front);
    const d = stone(i + 1, radius, front);
    face(a, b, c, d, key ? 0.96 : 0.78 + 0.065 * (i % 2));
    face(a, d, stone(i + 1, radius, 0.21), stone(i, radius, 0.21), 0.34);
    face(b, c, stone(i + 1, r, 0.21), stone(i, r, 0.21), 0.92);
  }
}

// The two-storey portal set into the Monadnock's precast base.
// https://commissions.sfplanning.org/hpcpackets/2014.1349H.pdf#page=42
function portal(box: Box, paint: Paint, x: number, z: number, height: number) {
  const spring = z + height - 2.72;
  arch(box, paint, x, spring, 1.98, 1.06);
  // A bronze fanlight sits back from the stone arch. Light each wedge
  // separately so the radial muntins stay dark against the lobby.
  const fan = (a: number) => box.point(x + 1.96 * Math.cos(a), 0.53, spring + 1.96 * Math.sin(a));
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI) / 9;
    const b = ((i + 1) * Math.PI) / 9;
    const center = box.point(x, 0.53, spring);
    for (const p of [center, fan(a + 0.025), fan(b - 0.025)]) paint(p, lantern);
  }
  box(x, 0.38, 3.94, 0.28, z, spring, bronze);
  box(x, 0.55, 3.72, 0.05, z + 3.7, spring - 0.15, lantern);
  for (let i = -2; i <= 2; i++)
    box(x + 0.62 * i, 0.59, 0.07, 0.06, z + 3.7, spring - 0.15, bronze);
  box(x, 0.55, 3.25, 0.13, z + 0.11, z + 3.5, [0.14, 0.17, 0.21]);
  for (const side of [-1, 1]) {
    const jamb = x + side * 2.19;
    box(jamb, 0.52, 0.43, 1.04, z, spring, granite);
    box(jamb, 0.56, 0.65, 1.15, spring - 0.24, spring, ivory);
    box(x + side * 0.83, 0.64, 1.46, 0.06, z + 0.42, z + 3.34, lantern);
    box(x + side * 0.83, 0.69, 1.46, 0.06, z + 2.73, z + 2.82, bronze);
    box(x + side * 0.18, 0.72, 0.06, 0.11, z + 1.05, z + 1.79, bronze);
    box(jamb, 1.11, 0.23, 0.26, z + 2.61, z + 3.35, lantern);
  }
}

export function marketFacade(
  id: string,
  box: Box,
  paint: Paint,
  span: number,
  base: number,
  roof: number,
  floors: number,
  front: boolean,
  corner: boolean,
) {
  const phelan = id === PHELAN;
  const stone = phelan ? cream : buffBrick;
  const plinth = phelan ? bronze : granite;
  const rise = (roof - base) / floors;
  const bays = windowBays(span, id);
  const width = span / bays;
  const center = span / 2;
  const retail = base + rise * 2;
  const principal = front || corner || (phelan && span > 80);
  const portalBay = !phelan && front ? Math.floor(bays / 2) : -1;
  if (span < 3 && !corner) {
    box(center, 0, span, 0.95, base, roof + 0.84, stone);
    return;
  }

  // Projecting cornices wrap the narrow end of the flatiron.
  const join = corner ? 0.66 : 0;
  box(center, 0, span + join, 1.03, roof - 0.64, roof + 0.78, stone);
  box(center, 0, span + join, 1.58, roof + 0.78, roof + 0.98, ivory);
  box(center, 0, span + join, 1.94, roof - 0.51, roof - 0.32, ivory);
  box(center, 0, span + join, 1.62, retail - 0.34, retail - 0.07, stone);
  box(center, 0, span + join, 1.87, retail - 0.07, retail + 0.1, ivory);
  if (principal) {
    const ledge = roof - (phelan ? 2 : 1) * rise;
    box(center, 0.54, span + join, 1.56, ledge - 0.17, ledge + 0.12, ivory);
    const brackets = Math.round(span / 0.83);
    for (let k = 0; k < brackets; k++) {
      const u = (k + 0.5) * span / brackets;
      box(u, 0.78, 0.35, 0.93, ledge - 0.57, ledge - 0.17, stone);
      box(u, 0.7, 0.22, 0.46, roof - 0.85, roof - 0.51, cream);
    }
  }

  for (let k = 0; k <= bays; k++) {
    const u = k * width;
    const pier = corner ? 0.38 : phelan ? 0.75 : 0.97;
    box(u, 0.15, pier, 0.97, base, retail - 0.34, plinth);
    box(u, 0.16, pier, 0.9, retail + 0.1, roof - 0.64, stone);
    if (principal) {
      box(u, 0.61, pier * 0.58, 0.25, retail + 0.3, roof - 0.95, stone);
      box(u, 0.6, pier + 0.27, 0.44, roof - 1.23, roof - 0.95, ivory);
      box(u, 0.6, pier + 0.2, 0.42, retail + 0.1, retail + 0.37, cream);
    }
    if (k === bays) break;
    const x = u + width / 2;
    if (k === portalBay) portal(box, paint, x, base, rise * 2);
    else {
      box(x, 0, width, 1.19, base + rise - 0.45, base + rise + 0.44, plinth);
      if (principal && !corner) {
        box(x, 0.91, width - 0.23, 2.29, base + 3.32, base + 3.54, lead);
        box(x, 1.91, width - 0.48, 0.22, base + 3.26, base + 3.32, lantern);
      }
    }
    for (let floor = 2; floor < floors; floor++) {
      const z = base + floor * rise;
      const trim = phelan || floor === floors - 1 ? cream : buffBrick;
      const bottom = floor === 2 ? z + 0.1 : z - 0.49;
      box(x, 0.13, width - pier, 0.79, bottom, z + 0.67, trim);
      box(x, 0.47, width - pier + 0.15, 0.35, z + 0.61, z + 0.76, ivory);
      if (corner) {
        box(x, 0.53, width + 0.51, 0.5, z + 0.34, z + 0.48, ivory);
        box(x, 0.46, width + 0.45, 0.52, z - 0.4, z - 0.31, cream);
      }
      if (!corner) {
        for (const side of [-1, 1])
          box(x + side * width / 6, 0.35, 0.22, 0.31, z + 0.76, z + rise - 0.5, trim);
      }
      if (phelan && principal && floor === floors - 1) {
        const radius = (width - pier) * 0.43;
        arch(box, paint, x, roof - 0.62 - radius, radius, 0.81);
      } else if (!phelan) {
        box(x, 0.28, width - pier, 0.08, z + 2.19, z + 2.28, bronze);
        box(x, 0.51, width, 0.22, z + 0.34, z + 0.42, granite);
      }
    }
  }
}

// The Spanish Mediterranean bungalow near the east end of the Phelan
// roof has a 653 sq ft plan and a clay tile cap over stucco walls.
// https://www.thorntontomasetti.com/project/phelan-building-penthouse-renovation
export function bungalow(
  box: Box,
  roof: number,
  paint: Paint,
  axis: (x: number, y: number, angle: number) => Box,
) {
  const z = roof + 0.08;
  const tile: RGB = [0.67, 0.3, 0.18];
  const glass: RGB = [0.39, 0.56, 0.72];
  // The aerial shows a clipped rectangle with its two arches facing
  // Grant. Each short diagonal also holds a steel-framed window.
  const outline = [
    [-2.56, -26], [2.56, -26], [4.7, -27.9], [4.7, -31.1],
    [2.56, -33], [-2.56, -33], [-4.7, -31.1], [-4.7, -27.9],
  ];
  for (let i = 0; i < outline.length; i++) {
    const [u, v] = outline[i];
    const [endU, endV] = outline[(i + 1) % outline.length];
    const a = box.point(u, v, z);
    const b = box.point(endU, endV, z);
    const span = Math.hypot(endU - u, endV - v);
    const wall = axis(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    wall(span / 2, -0.13, span + 0.12, 0.26, z, z + 4.56, cream);
    wall(span / 2, 0, span + 0.23, 0.41, z + 4.56, z + 4.72, ivory);
    wall(span / 2, 0, span + 0.36, 0.53, z + 4.72, z + 4.81, granite);
    const bays = span > 4 ? 2 : 1;
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * span / bays;
      wall(x, 0.05, 2.08, 0.12, z + 0.43, z + 3.24, bronze);
      for (const pane of [-1, 1]) {
        wall(x + pane * 0.5, 0.13, 0.89, 0.06, z + 0.53, z + 3.14, i === 0 ? lantern : light);
      }
      for (let row = 1; row <= 3; row++) {
        const bar = z + 0.48 + row * 0.66;
        wall(x, 0.18, 2.04, 0.06, bar, bar + 0.07, bronze);
      }
      if (bays === 2) {
        arch(wall, paint, x, z + 3.24, 1, 0.36);
        const fan = (t: number) => wall.point(x + Math.cos(t), 0.15, z + 3.24 + Math.sin(t));
        for (let k = 0; k < 7; k++) {
          const p = wall.point(x, 0.15, z + 3.24);
          for (const point of [p, fan((k + 0.06) * Math.PI / 7), fan((k + 0.94) * Math.PI / 7)])
            paint(point, light);
        }
      }
    }
    const tiles = Math.ceil(span / 0.27);
    for (let j = 0; j < tiles; j++) {
      const width = span / tiles;
      wall((j + 0.5) * width, 0.01, width, 0.67, z + 4.81, z + 5.03 + 0.04 * (j % 2), j % 3 ? tile : bronze);
    }
    for (const point of [a, b, box.point(0, -29.5, z)]) {
      paint([point[0], point[1], z + 4.75], granite);
    }
  }
  for (let step = 0; step < 3; step++)
    box(0, -24.7 - step * 0.33, 4.82, 2.6 - step * 0.66, z, z + 0.15 * (step + 1), ivory);

  // Paired rows of ridged glass skylights follow the widening roof.
  function skylight(x: number, y: number, width: number, length: number, base: number) {
    box(x, y, width, length, base, base + 0.22, granite);
    const bays = Math.ceil(length / 1.45);
    for (const side of [-1, 1]) {
      for (let j = 0; j < bays; j++) {
        const pane = (k: number, inset: number, ridge: boolean) => box.point(
          x + (ridge ? 0 : side * width / 2),
          y - length / 2 + length * k / bays + inset,
          base + (ridge ? 0.94 : 0.22),
        );
        const a = pane(j, 0.05, false), b = pane(j + 1, -0.05, false);
        const c = pane(j + 1, -0.05, true), d = pane(j, 0.05, true);
        for (const p of [a, b, c, c, d, a]) paint(p, glass, side > 0 ? 0.7 : 1.14);
      }
      const end = y + side * length / 2;
      for (const p of [box.point(x, end, base + 0.94), box.point(x - width / 2, end, base + 0.22), box.point(x + width / 2, end, base + 0.22)])
        paint(p, glass);
    }
    box(x, y, 0.13, length, base + 0.91, base + 0.99, ivory);
  }
  box(0, -36, 6, 6, z, z + 2.95, cream);
  skylight(0, -36, 5.7, 5.74, z + 2.95);
  skylight(0, -10, 2.23, 3.5, z);
  for (const side of [-1, 1]) {
    for (const distance of [17, 25, 33, 41, 49, 57]) {
      skylight(side * (distance * 0.31 - 2.25), -distance, 2.1, 4.6, z);
    }
  }
  const pole = 0;
  const depth = -2.8;
  box(pole, depth, 0.21, 0.21, z, z + 14.8, lead);
  // The roof flag flies down Market. Shape the cloth with one broad fold.
  const red: RGB = [0.83, 0.21, 0.19];
  const blue: RGB = [0.15, 0.24, 0.47];
  function cloth(i: number, stripe: number) {
    const t = i / 15;
    return box.point(
      pole - t * 2.75,
      depth - t * 4.5 + Math.sin(t * 7) * 0.38,
      z + 14.45 - stripe * 0.19 - 0.68 * t * t,
    );
  }
  for (let i = 0; i < 15; i++) {
    for (let stripe = 0; stripe < 13; stripe++) {
      const color = i < 6 && stripe < 7 ? blue : stripe % 2 ? ivory : red;
      const a = cloth(i, stripe), b = cloth(i + 1, stripe);
      const c = cloth(i + 1, stripe + 1), d = cloth(i, stripe + 1);
      for (const p of [a, b, c, c, d, a]) paint(p, color, 0.86 + 0.14 * Math.cos(i * 0.48));
    }
  }
}
