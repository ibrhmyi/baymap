import type { Front, Kit, Paint } from "./oldFronts";

/** Paints and pieces of ornament the old fronts share. */
export const stone = (hex: number): Paint => ({ hex, skin: "stone" });
export const brick = (hex: number): Paint => ({ hex, skin: "brick" });
export const metal = (hex: number): Paint => ({ hex, skin: "metal" });
export const iron = metal(0x3a3a3b);
export const tarred = metal(0x6d6a66);

/** Half a round shaft against the wall, standing `r` out from v. */
export function column(f: Front, u: number, r: number, lo: number, hi: number, v: number, paint: Paint, top = r, facets = 6) {
  const spot = (i: number, radius: number): [number, number] => {
    const t = (Math.PI * i) / facets;
    return [u - Math.cos(t) * radius, v + Math.sin(t) * radius];
  };
  for (let i = 0; i < facets; i++) {
    const [a, b, c, d] = [spot(i, r), spot(i + 1, r), spot(i + 1, top), spot(i, top)];
    const t = (Math.PI * (i + 0.5)) / facets, side = -Math.cos(t), out = Math.sin(t);
    const turn = f.kit.heading([f.dir[0] * side + f.n[0] * out, f.dir[1] * side + f.n[1] * out]);
    f.quad([[...a, lo], [...b, lo], [...c, hi], [...d, hi]], paint, turn, [[i * 0.2, lo], [i * 0.2 + 0.2, lo], [i * 0.2 + 0.2, hi], [i * 0.2, hi]]);
  }
}

/** A moulded frame round a window, `w` wide, on a sill that stands out further. */
export function surround(f: Front, u0: number, u1: number, lo: number, hi: number, w: number, v: number, out: number, paint: Paint) {
  f.block(u0 - w, u0, lo, hi, v, v + out, paint);
  f.block(u1, u1 + w, lo, hi, v, v + out, paint);
  f.block(u0 - w, u1 + w, hi, hi + w, v, v + out, paint);
  f.block(u0 - w, u1 + w, lo - 0.2, lo, v, v + out + 0.14, paint);
}

/** The stones of an arch: a ring from r0 to r1 round (u, z), standing out from v. */
export function archivolt(f: Front, u: number, z: number, r0: number, r1: number, v: number, out: number, paint: Paint, half = Math.PI / 2, steps = 10) {
  for (let i = 0; i < steps; i++) {
    const [s, t] = [i, i + 1].map((k) => -half + (2 * half * k) / steps);
    const at = (a: number, r: number): [number, number] => [u + Math.sin(a) * r, z + Math.cos(a) * r];
    const [a, b, c, d] = [at(s, r0), at(t, r0), at(t, r1), at(s, r1)];
    f.face([a, b, c, d], v + out, paint);
    f.quad([[d[0], v, d[1]], [c[0], v, c[1]], [c[0], v + out, c[1]], [d[0], v + out, d[1]]], paint, 7, [[0, 0], [1, 0], [1, out], [0, out]]);
    f.quad([[a[0], v, a[1]], [b[0], v, b[1]], [b[0], v + out, b[1]], [a[0], v + out, a[1]]], paint, 8, [[0, 0], [1, 0], [1, out], [0, out]]);
  }
}

/** A round boss, its rim turned to the street. */
export function boss(f: Front, u: number, z: number, r: number, v: number, out: number, paint: Paint) {
  const at = (i: number, k: number): [number, number] => [u + Math.cos((i * Math.PI) / 5) * r * k, z + Math.sin((i * Math.PI) / 5) * r * k];
  f.face(Array.from({ length: 10 }, (_, i) => at(i, 1)), v + out, paint);
  f.face(Array.from({ length: 10 }, (_, i) => at(i, 0.62)), v + out * 0.5 + 0.12, paint);
}

/** Evenly set blocks along a course: dentils, brackets. */
export function teeth(f: Front, from: number, to: number, step: number, w: number, lo: number, hi: number, v: number, out: number, paint: Paint) {
  const count = Math.max(1, Math.round((to - from - w) / step));
  for (let i = 0; i <= count; i++) {
    const u = from + ((to - from - w) * i) / count;
    f.block(u, u + w, lo, hi, v, out, paint);
  }
}

/** Heights as drawn; in an opened office the storeys follow the map's even grid. */
export function levels(kit: Kit, floors: number[]) {
  return (z: number) => {
    if (!kit.bare || z < 0) return z;
    const i = Math.min(floors.length - 2, floors.findIndex((_, k) => z < (floors[k + 1] ?? Infinity)));
    return (i + (z - floors[i]) / (floors[i + 1] - floors[i])) * kit.storey;
  };
}

/** An iron balcony with a railing, and no stair. */
export function balcony(f: Front, u: number, w: number, z: number, v: number, deep: number, paint: Paint) {
  const out = v + deep;
  f.block(u, u + w, z - 0.1, z, v, out, paint);
  f.block(u, u + w, z + 0.94, z + 1, out - 0.05, out, paint);
  for (const end of [u, u + w - 0.05]) f.block(end, end + 0.05, z + 0.94, z + 1, v, out, paint);
  const posts = Math.round(w / 0.3);
  for (let k = 0; k <= posts; k++) f.block(u + (k / posts) * (w - 0.04), u + (k / posts) * (w - 0.04) + 0.04, z, z + 0.95, out - 0.045, out - 0.01, paint);
}

/** A round moulding laid along the wall, its ends open to view. */
export function roll(f: Front, u0: number, u1: number, z: number, r: number, v: number, paint: Paint) {
  const facets = 6;
  const at = (i: number): [number, number] => [v + Math.sin((Math.PI * i) / facets) * r, z - Math.cos((Math.PI * i) / facets) * r];
  for (let i = 0; i < facets; i++) {
    const [a, b] = [at(i), at(i + 1)], up = i >= facets / 2 + 1 ? 7 : i < facets / 2 - 1 ? 8 : f.kit.heading(f.n);
    f.quad([[u0, a[0], a[1]], [u1, a[0], a[1]], [u1, b[0], b[1]], [u0, b[0], b[1]]], paint, up, [[u0, a[1]], [u1, a[1]], [u1, b[1]], [u0, b[1]]]);
    for (const [u, s] of [[u0, -1], [u1, 1]])
      f.quad([[u, v, z], [u, ...a], [u, ...b], [u, v, z]], paint, f.kit.heading([f.dir[0] * s, f.dir[1] * s]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

/** A half-barrel of canvas over a door. */
export function barrel(f: Front, u: number, w: number, spring: number, rise: number, v: number, reach: number, paint: Paint) {
  const steps = 8, at = (i: number): [number, number] => [u - Math.cos((Math.PI * i) / steps) * (w / 2), spring + Math.sin((Math.PI * i) / steps) * rise];
  f.face([...Array.from({ length: steps + 1 }, (_, i) => at(i)).reverse()], v + reach, paint);
  for (let i = 0; i < steps; i++) {
    const [a, b] = [at(i), at(i + 1)], steep = i < 2 ? -1 : i > steps - 3 ? 1 : 0;
    const turn = steep ? f.kit.heading([f.dir[0] * steep, f.dir[1] * steep]) : 7;
    f.quad([[a[0], v, a[1]], [a[0], v + reach, a[1]], [b[0], v + reach, b[1]], [b[0], v, b[1]]], paint, turn, [[0, 0], [reach, 0], [reach, 1], [0, 1]]);
  }
  f.rect(u - w / 2, u + w / 2, spring - 0.3, spring, v + reach, paint);
}

/** Seven rows of five, top first, each row a number in base 32. */
const glyphs: Record<string, string> = {
  A: "ehhvhhh", B: "uhhuhhu", C: "ehggghe", D: "uhhhhhu", E:"vgguggv", F: "vgguggg", G: "ehgnhhe", H: "hhhvhhh", I: "e44444e", K: "hikokih", L: "ggggggv",
  M: "hrllhhh", N: "hhpljhh", O: "ehhhhhe", P: "uhhuggg", R: "uhhukih", S: "fgge11u", T: "v444444", U: "hhhhhhe", V: "hhhhha4", W: "hhhllrh", Y: "hha4444",
  "&": "cik8lid", ".": "00000cc", "-": "0004000", "0": "ehjlphe", "1": "4c4444e", "2": "eh1248v", "3": "v2421he", "4": "26aiv22", "5": "vgu11he", "6": "egguhhe", "8": "ehhehhe", "9": "ehhf12c",
};

/** Raised or painted letters `size` high, starting at u; returns how long the line is. */
export function letters(f: Front, text: string, u: number, z: number, size: number, v: number, paint: Paint, draw = true) {
  const dot = size / 7;
  let at = u;
  for (const sign of text) {
    const rows = glyphs[sign];
    if (rows && draw) [...rows].forEach((row, j) => {
      const bits = parseInt(row, 32);
      for (let i = 0; i < 5;) {
        let long = 0;
        while (i + long < 5 && bits & (16 >> (i + long))) long++;
        if (long) f.rect(at + (i - 0.14) * dot, at + (i + long + 0.14) * dot, z + size - (j + 1.1) * dot, z + size - (j - 0.1) * dot, v, paint);
        i += long + 1;
      }
    });
    at += (rows ? 6 : 3.5) * dot;
  }
  return at - u - dot;
}
