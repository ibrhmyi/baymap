import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { archivolt, boss, levels, metal, stone, tarred, teeth } from "./oldPaint";
import { stack } from "./oldTowers";

/** One of the eight eagles, four metres tall, wings folded, on a bracket. */
function eagle(kit: Kit, f: Front, u: number, z: number, v: number, paint: ReturnType<typeof stone>) {
  const part = (a: number, b: number, v0: number, v1: number, lo: number, hi: number, inset: number) => kit.solid(f, [u + a, u + b], [v + v0, v + v1], z + lo, z + hi, paint, paint, inset);
  f.block(u - 0.85, u + 0.85, z - 0.6, z, v - 0.2, v + 1.15, paint);
  part(-0.6, 0.6, 0, 0.95, 0, 1.1, 0.02);
  part(-0.72, 0.72, 0, 1.1, 1.1, 2.9, 0.16);
  for (const s of [-1, 1]) {
    const [a, b] = [s * 0.62, s * 1.1].sort((p, q) => p - q);
    part(a, b, -0.1, 0.8, 0.35, 3.05, 0.12);
  }
  part(-0.36, 0.36, 0.2, 1.15, 2.9, 3.75, 0.1);
  part(-0.13, 0.13, 1.05, 1.42, 3.05, 3.45, 0.04);
}

/**
 * 140 New Montgomery, the Pacific Telephone Building: Miller & Pflueger with
 * A. A. Cantin, 1925. After the Society of Architectural Historians' entry and
 * a 1925 article, both read as search excerpts, and Wikipedia: 26 storeys, an L
 * with its long front on New Montgomery and a wing down Minna Street, nearly all
 * in terracotta of several granite greys; continuous pilasters that make
 * vertical flutes, little columns of bells under the windows, arched windows, slight
 * setbacks at the 18th and 24th floors behind parapets, an entrance arch
 * trimmed with bells under a great Bell emblem, and eight eagles thirteen feet
 * tall round the top. The site counts over 1,300 windows, about fifty a floor,
 * which sets their spacing here. How they are grouped, where the arches and
 * the eagles stand and the walls on the court are guesses. The map ends at the
 * top floor, seven metres under the crown, and has one block without setbacks,
 * so the lower floors step out from it instead.
 * https://sah-archipedia.org/buildings/CA-01-075-0003
 * https://en.wikipedia.org/wiki/140_New_Montgomery
 */
function telephone(kit: Kit) {
  const clay = stone(0xc6c3ba), pale = stone(0xd3d0c7), deep = stone(0xaeaca5), foot = stone(0x9b9a95), dark = metal(0x33332f), plain = stone(0xb5b2a9), carve = 0xb9b6ad;
  const F = stack(kit, [0, 6.4, 11.2], 24, kit.top, []), h = levels(kit, F), n = F.length - 1, rim = kit.deck + 0.5;
  const front = kit.fronts.find((f) => f.faces(46, 8) && f.span > 40)!, minna = kit.fronts.find((f) => f.faces(314, 8) && f.span > 40)!, natoma = kit.fronts.find((f) => f.faces(134, 8) && f.span < 20 && f.span > 15)!;
  const planes = [1.3, 0.85, 0.4], steps = [2, 17, 23, n];
  kit.square([front, minna, natoma], planes[0]);

  const street = (f: Front, bays: number, gate: number, eagles: number[]) => {
    const edge = 0.9, pitch = (f.span - 2 * edge) / bays, pier = 0.8, w = pitch - 2 * pier;
    const at = Array.from({ length: bays }, (_, i) => edge + i * pitch + pier), lines = Array.from({ length: bays + 1 }, (_, i) => edge + i * pitch);

    // Two storeys at the street, and the arch with its bells.
    const V = planes[0], [left, right] = f.ends(V), base = h(F[2]), back = V - 0.7;
    const c = at[gate] + w / 2, r = w / 2 + 0.25, crown = h(7.7);
    f.wall(-1.3, base, V, clay, at.map((u, i) => (i === gate
      ? { u: c - r, w: 2 * r, lo: 0.05, hi: crown, arch: Math.min(r, crown - 3), back }
      : { u, w, lo: 0.6, hi: base - 1.3, back })));
    f.close(V, -1.3, base, clay);
    at.forEach((u, i) => {
      if (i === gate) return;
      f.glaze({ u, w, lo: 0.6, hi: h(5), back, sash: { cols: 3, rows: 2, group: 1, shop: true } });
      f.glaze({ u, w, lo: h(6.4) + 0.5, hi: base - 1.3, back, sash: { cols: 4, rows: 2, group: 2 } });
      f.block(u, u + w, h(5), h(6.4) + 0.5, back, V - 0.2, deep);
      f.carved(u + 0.15, u + w - 0.15, h(5) + 0.35, h(6.4) + 0.2, V - 0.17, carve, 0.8);
      f.block(u + w / 2 - 0.15, u + w / 2 + 0.15, h(6.4) + 0.5, base - 1.3, back, V - 0.1, pale);
    });
    for (const [i, x] of lines.entries()) if (gate < 0 || (i !== gate && i !== gate + 1)) {
      f.block(x - 0.62, x + 0.62, 0.6, base - 0.75, V, V + 0.2, clay);
      f.block(x - 0.3, x + 0.3, 0.6, base - 0.75, V + 0.2, V + 0.34, pale);
    }
    f.band(-1.3, 0.6, V, V + 0.42, foot);
    f.carved(left, right, base - 0.75, base - 0.2, V + 0.05, carve, 0.55);
    f.band(base - 0.2, base + 0.25, V, V + 0.45, pale);
    if (gate >= 0) {
      f.glaze({ u: c - r, w: 2 * r, lo: 0.05, hi: crown, arch: Math.min(r, crown - 3), back, sash: { cols: 6, rows: 5, shop: true } });
      f.block(c - r, c + r, h(3.1), h(3.5), back, back + 0.3, dark);
      for (const k of [-0.36, 0.36]) f.block(c + k * 2 * r - 0.07, c + k * 2 * r + 0.07, 0.05, h(3.1), back, back + 0.24, dark);
      if (!kit.bare) {
        const mid = crown - r, ring = r + 0.72;
        archivolt(f, c, mid, r, r + 0.36, V, 0.3, pale, Math.PI / 2, 16);
        archivolt(f, c, mid, r + 0.36, r + 0.95, V, 0.16, deep, Math.PI / 2, 16);
        for (let k = 0; k <= 12; k++) {
          const t = Math.PI * (k / 12), x = c - Math.cos(t) * ring, z = mid + Math.sin(t) * ring;
          f.block(x - 0.15, x + 0.15, z - 0.17, z - 0.08, V + 0.16, V + 0.34, pale);
          f.block(x - 0.09, x + 0.09, z - 0.08, z + 0.15, V + 0.16, V + 0.3, pale);
        }
        // The emblem: a bell in a ring.
        const z = crown + 2.08, b = V + 0.57, k = 1.3;
        boss(f, c, z, 1.12, V, 0.5, pale);
        f.face(([[-0.42, -0.36], [0.42, -0.36], [0.42, -0.27], [0.29, -0.1], [0.24, 0.2], [0.12, 0.36], [-0.12, 0.36], [-0.24, 0.2], [-0.29, -0.1], [-0.42, -0.27]] as Point[]).map(([x, y]) => [c + k * x, z + k * y]), b, foot);
        f.rect(c - 0.12, c + 0.12, z - 0.62, z - 0.36 * k, b, foot);
      }
      for (const s of [-1, 1]) {
        const x = c + s * (r + 0.5);
        f.block(x - 0.42, x + 0.42, 0.6, kit.bare ? crown : crown - r, V, V + 0.3, clay);
      }
    }

    // Three stages of the shaft, each a little behind the one below.
    planes.forEach((v, k) => {
      const [from, to] = [steps[k], steps[k + 1]], last = k === 2, lo = h(F[from]), hi = last ? rim : h(F[to]), inner = v - 0.6;
      const sill = (i: number) => h(F[i] + 1.05), head = (i: number) => h(F[i] + 3.75), arched = to - 1;
      f.wall(lo, hi, v, clay, at.map((u) => ({ u, w, lo: sill(from), hi: head(arched), arch: kit.bare ? 0 : 1.05, back: inner })));
      f.close(v, lo, hi, clay);
      for (const u of at) {
        for (let i = from; i < to; i++) {
          f.glaze({ u, w, lo: sill(i), hi: i === arched ? head(i) : h(F[i] + 3.45), arch: i === arched && !kit.bare ? 1.05 : 0, back: inner, sash: { cols: 4, rows: 2, group: 2 } });
          if (i === from) continue;
          const [a, b] = [h(F[i - 1] + 3.45), sill(i)];
          f.rect(u, u + w, a, b, v - 0.22, deep);
          f.flat(u, u + w, inner, v - 0.22, b, pale);
          f.flat(u, u + w, inner, v - 0.22, a, deep, false);
          // The columns of bells, four to a panel.
          for (const e of [0.17, 0.33, 0.67, 0.83]) f.rect(u + e * w - 0.13, u + e * w + 0.13, a + 0.12, b - 0.12, v - 0.14, pale);
        }
        f.block(u + w / 2 - 0.17, u + w / 2 + 0.17, sill(from), head(arched) - 0.02, inner, v - 0.04, pale);
      }
      for (const x of lines) {
        const tip = hi + (last ? 0.9 : 1.5);
        f.block(x - 0.62, x + 0.62, lo, hi, v, v + 0.14, clay);
        f.block(x - 0.27, x + 0.27, lo, tip, v - (last ? 0.3 : 0), v + 0.34, pale);
        f.block(x - 0.45, x + 0.45, hi, tip - 0.55, v - 0.3, v + 0.24, clay);
      }
      f.carved(left, right, hi - 0.95, hi - 0.35, v + 0.04, carve, 0.6);
      if (last) {
        teeth(f, f.ends(v)[0], f.ends(v)[1], 0.7, 0.32, hi - 0.32, hi - 0.05, v, v + 0.2, pale);
        f.parapet(v, kit.top, rim, 0.45, clay, pale);
      } else {
        // The parapet that hides the step.
        f.band(hi - 0.3, hi + 0.8, planes[k + 1], v + 0.12, pale);
      }
    });
    for (const i of eagles) eagle(kit, f, lines[i], rim - 2.7, planes[2] + 0.35, pale);
  };
  street(front, 9, 4, [1, 3, 6, 8]);
  street(minna, 8, -1, [1, 7]);
  street(natoma, 3, -1, [1, 2]);

  // The court: plain walls and pairs of windows.
  for (const f of kit.fronts) {
    if (f === front || f === minna || f === natoma) continue;
    const bays = f.span < 6 ? 0 : Math.floor(f.span / 4.4), p = f.span / Math.max(1, bays);
    for (let i = 0; i < n; i++) f.wall(i ? h(F[i]) : -1.3, i === n - 1 ? kit.deck + 0.1 : h(F[i + 1]), 0.28, plain,
      i < 2 ? [] : Array.from({ length: bays }, (_, k) => ({ u: (k + 0.5) * p - 1.15, w: 2.3, lo: h(F[i] + 1.05), hi: h(F[i] + 3.45), back: 0.08, sash: { cols: 4, rows: 2, group: 2 } })));
    f.parapet(0.28, kit.top, kit.deck + 0.1, 0.35, plain, tarred);
    // The survey rounds the inner corners by a metre: a pier over each.
    if (f.left < -0.9 && f.span > 4 && f.span < 6) kit.solid(f, [0, 2.6], [0, 1.15], -1.3, kit.deck + 0.27, plain, tarred);
  }
}

export const skyline: Record<string, Design> = {
  "b-140-new-montgomery-st": { floors: 26, build: telephone },
};
