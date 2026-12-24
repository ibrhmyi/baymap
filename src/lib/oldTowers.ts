import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint, Sash } from "./oldFronts";
import { archivolt, balcony, boss, brick, column, levels, metal, stone, tarred, teeth } from "./oldPaint";

/** Downtown's older office towers, after written descriptions and city files. */

/** Storeys as drawn, then `many` even ones up to `last`, then the rest. */
export function stack(kit: Kit, first: number[], many: number, last: number, rest: number[]) {
  const from = first[first.length - 1], n = kit.bare ? kit.floors - (first.length - 1) - rest.length : many;
  return [...first, ...Array.from({ length: n }, (_, i) => from + ((i + 1) * (last - from)) / n), ...rest];
}

/** Glass storey by storey up a tall opening, with panels between. */
function ladder(f: Front, u: number, w: number, panes: Point[], back: number, sash: Sash, panel: Paint, out: number) {
  panes.forEach(([lo, hi], i) => {
    f.glaze({ u, w, lo, hi, back, sash });
    if (i) f.block(u, u + w, panes[i - 1][1], lo, back, out, panel);
  });
}

/**
 * 111 Sutter, the Hunter-Dulin Building: Schultze & Weaver, 1927. After its
 * National Register form, read as search excerpts: matching sand-coloured terracotta
 * over a granite foot, lead-coated copper panels, grey brick at the back; a
 * ground floor of round arches a storey high, on Sutter three either side of a
 * barrel-vaulted entrance two storeys tall with four-foot openings beside it;
 * a cornice on animal heads over a deep floral frieze; from the third floor to
 * the seventeenth nine paired bays on Sutter and five on Montgomery, between
 * corner piers three times as wide with one window each, framed and with a
 * balcony on the third and seventeenth; above that five bays and three, the
 * corners set back nine feet; arched windows on the twentieth; a gabled and
 * dormered mansard of brown glazed tile under a pierced copper cresting.
 * The map's block runs square to the top, so the set-back corners lie in its
 * face instead and the roof leans by a metre only. The arches on Montgomery,
 * the number of dormers and the rear windows are guesses.
 * https://npgallery.nps.gov/pdfhost/docs/NRHP/Text/97000348.pdf
 */
function dulin(kit: Kit) {
  const sand = stone(0xcfc0a3), pale = stone(0xd9ccb2), foot = stone(0x8d8880), lead = metal(0x737a78), copper = metal(0x6b8f7e), tile = brick(0x84553a), grey = brick(0x9b958b), dark = metal(0x35332f), carve = 0xcbbb9d;
  const W = 0.75, back = 0.2, eave = kit.top - 11.6;
  const floors = stack(kit, [0, 6.7, 11.4], 18, eave, [eave + 4.2, eave + 8, kit.top]), h = levels(kit, floors), n = floors.length;
  const crown = n - 4, shelf = crown - 3; // the first roof storey, and the eighteenth floor
  const [south, jog] = kit.fronts.filter((f) => f.faces(81, 6)).sort((a, b) => b.span - a.span), sutter = kit.fronts.find((f) => f.faces(351, 6) && f.span > 20)!;
  // The outline steps a foot along Montgomery Street; the front does not.
  const east = south.part(0, south.span + jog.span), north = sutter.part(-0.3, sutter.span);
  for (const f of [east, north]) for (const side of ["left", "right"] as const) Object.defineProperty(f, side, { value: 1 });
  east.stop = [W, Infinity];
  north.stop = [Infinity, W];

  const wall = (f: Front, bays: number) => {
    const street = f === north, corner = 4.5, pier = 1.55, wide = (f.span - 2 * corner - (bays - 1) * pier) / bays, pitch = wide + pier;
    const us = Array.from({ length: bays }, (_, i) => corner + i * pitch), c = f.span / 2, [left, right] = f.ends(W);

    // The ground floor and the entrance.
    const gate = 2.6, slim = 1.22, arches: Point[] = [];
    if (street) {
      const inner = c - gate - 0.9 - slim - 0.9, w = (inner - 1.6) / 3;
      for (let i = 0; i < 3; i++) arches.push([1.6 + i * w, w - 0.9], [f.span - 1.6 - (i + 1) * w + 0.9, w - 0.9]);
    } else {
      const w = (f.span - 2.6) / 5;
      for (let i = 0; i < 5; i++) arches.push([1.3 + 0.45 + i * w, w - 0.9]);
    }
    const slits: Point[] = street ? [[c - gate - 0.9 - slim, slim], [c + gate + 0.9, slim]] : [];
    f.wall(-1.3, h(6.7), W, sand, [
      ...arches.map(([u, w]) => ({ u, w, lo: 0.7, hi: h(5.6), arch: Math.min(w / 2, 2.4), back })),
      ...slits.map(([u, w]) => ({ u, w, lo: 0.7, hi: h(4.6), back, sash: { cols: 1, rows: 3 } })),
      ...(street ? [{ u: c - gate, w: 2 * gate, lo: 0.05, hi: h(6.7), back }] : []),
    ]);
    for (const [u, w] of arches) {
      const r = w / 2;
      f.glaze({ u, w, lo: 0.7, hi: h(5.6), arch: Math.min(r, 2.4), back, sash: { cols: 4, rows: 3, shop: true } });
      f.block(u, u + w, h(3.1), h(3.45), back, back + 0.24, dark);
      for (const k of [1 / 3, 2 / 3]) f.block(u + w * k - 0.06, u + w * k + 0.06, 0.7, h(3.1), back, back + 0.2, dark);
      if (!kit.bare) archivolt(f, u + r, 5.6 - r, r, r + 0.42, W, 0.14, pale);
      boss(f, u + r, h(6.15), 0.36, W, 0.2, pale);
    }
    f.band(-1.3, 0.7, W, W + 0.16, foot);
    if (street) {
      f.wall(h(6.7), h(10.1), W, sand, [
        { u: c - gate, w: 2 * gate, lo: h(6.7), hi: h(9.6), arch: Math.min(gate, h(9.6) - h(6.7)), back },
        ...us.filter((u) => Math.abs(u + wide / 2 - c) > pitch * 0.9).map((u) => ({ u: u + 0.1, w: wide - 0.2, lo: h(7.6), hi: h(9.8), back, sash: { cols: 4, rows: 2, group: 2 } })),
        ...[1.6, f.span - 3].map((u) => ({ u, w: 1.4, lo: h(7.6), hi: h(9.8), back, sash: { cols: 2, rows: 2 } })),
      ]);
      f.glaze({ u: c - gate, w: 2 * gate, lo: 0.05, hi: h(9.6), arch: Math.min(gate, h(9.6) - h(6.7)), back, sash: { cols: 6, rows: 5, shop: true } });
      f.block(c - gate, c + gate, h(3.2), h(3.7), back, back + 0.3, dark);
      if (!kit.bare) for (const [r, o] of [[gate, 0.12], [gate + 0.36, 0.24]]) archivolt(f, c, 9.6 - gate, r, r + 0.32, W, o, pale, Math.PI / 2, 14);
      for (const s of [-1, 1]) f.block(c + s * (gate + 0.36) - 0.32, c + s * (gate + 0.36) + 0.32, 0, h(7), W, W + 0.2, pale);
    } else f.wall(h(6.7), h(10.1), W, sand, [
      ...us.map((u) => ({ u: u + 0.1, w: wide - 0.2, lo: h(7.6), hi: h(9.8), back, sash: { cols: 4, rows: 2, group: 2 } })),
      ...[1.6, f.span - 3].map((u) => ({ u, w: 1.4, lo: h(7.6), hi: h(9.8), back, sash: { cols: 2, rows: 2 } })),
    ]);
    f.wall(h(10.1), h(11.4), W, sand);
    const parts: Point[] = street ? [[left, c - gate - 0.8], [c + gate + 0.8, right]] : [[left, right]];
    for (const [a, b] of parts) f.block(a, b, h(6.75), h(7.05), W, W + 0.22, pale);
    f.carved(left, right, h(10.15), h(10.95), W + 0.06, carve, 0.85);
    teeth(f, left - 0.2, right + 0.2, 1.4, 0.42, h(10.55), h(11), W, W + 0.6, pale);
    f.band(h(11), h(11.3), W, W + 0.85, pale);

    // The shaft: bays sunk between piers, floors three to seventeen.
    const sink = (u: number, w: number, from: number, to: number, end = 0) => {
      const panes = Array.from({ length: to - from }, (_, i) => [h(floors[from + i] + 0.95), h(floors[from + i] + 3.05)] as Point);
      if (end) panes[panes.length - 1][1] = Math.min(h(floors[to]) - 0.15, h(floors[to - 1] + 3.05) + end);
      ladder(f, u, w, panes, back, { cols: 4, rows: 2, group: 2 }, lead, back + 0.12);
      f.block(u + w / 2 - 0.14, u + w / 2 + 0.14, panes[0][0], panes[panes.length - 1][1] - (end ? 0.5 : 0), back, back + 0.34, pale);
      return { u, w, lo: panes[0][0], hi: panes[panes.length - 1][1], back };
    };
    f.wall(h(floors[2]), h(floors[shelf]), W, sand, us.map((u) => sink(u, wide, 2, shelf)), 4.2, f.span - 4.2);
    for (let i = 2; i < shelf; i++) {
      const z = floors[i], fancy = i === 2 || i === shelf - 1;
      const one: Hole = { u: 1.45, w: 1.5, lo: h(z + 0.95), hi: h(z + 3.05), back: 0.35, sash: { cols: 2, rows: 2 } }, two = { ...one, u: f.span - 2.95 };
      f.wall(h(z), h(floors[i + 1]), W, sand, [one], undefined, 4.2);
      f.wall(h(z), h(floors[i + 1]), W, sand, [two], f.span - 4.2, undefined);
      if (fancy) for (const { u, w, lo, hi } of [one, two]) {
        for (const x of [u - 0.32, u + w]) f.block(x, x + 0.32, lo, hi, W, W + 0.18, pale);
        f.block(u - 0.5, u + w + 0.5, hi, hi + 0.35, W, W + 0.4, pale);
        balcony(f, u - 0.6, w + 1.2, lo, W, 0.8, dark);
        f.block(u - 0.4, u + w + 0.4, lo - 0.5, lo - 0.1, W, W + 0.5, pale);
      }
    }
    // Small arches between the sixteenth and seventeenth, on the piers alone.
    const lift = h(floors[shelf - 1]);
    for (const u of [0.4, f.span - 4, ...us.slice(1).map((u) => u - pier)]) {
      const w = u < 1 || u > f.span - 5 ? 3.6 : pier;
      f.block(u, u + w, lift - 0.1, lift + 0.22, W, W + 0.32, pale);
      teeth(f, u, u + w, 0.52, 0.24, lift - 0.5, lift - 0.1, W, W + 0.24, pale);
    }
    const ledge = h(floors[shelf]);
    f.band(ledge - 0.3, ledge, W, W + 0.3, pale);
    f.band(ledge, ledge + 0.22, 0.3, W + 0.42, pale);

    // Above it the bays draw together; the corners fall back.
    const few = bays - (bays > 6 ? 4 : 2), a = us[(bays - few) / 2] - pier, b = f.span - a, foot0 = h(eave), low = 0.3;
    const upper = us.slice((bays - few) / 2, (bays + few) / 2);
    f.wall(ledge, foot0, W, sand, upper.map((u) => sink(u, wide, shelf, crown, 0)), a, b);
    for (const u of upper) {
      const top = h(floors[crown - 1] + 3.05);
      if (!kit.bare) archivolt(f, u + wide / 2, top - 0.35, wide / 2 - 0.1, wide / 2 + 0.32, W, 0.16, pale);
      f.rect(u + 0.08, u + wide - 0.08, h(floors[crown - 1] + 0.1), h(floors[crown - 1] + 0.8), back + 0.15, pale);
    }
    f.side(a, 0.3, W, ledge, foot0 + 0.5, sand, -1);
    f.side(b, 0.3, W, ledge, foot0 + 0.5, sand, 1);
    const [l, r] = f.ends(low);
    for (let i = shelf; i < crown; i++) for (const [from, to] of [[l, a], [b, r]]) {
      const m = (Math.max(0, from) + Math.min(f.span, to)) / 2;
      f.wall(h(floors[i]), h(floors[i + 1]), low, sand, [-1.75, 0.55].map((d) => ({ u: m + d, w: 1.2, lo: h(floors[i] + 0.95), hi: h(floors[i] + 3.05), back: 0.08, sash: { cols: 2, rows: 2 } })), from, to);
    }
    for (const [from, to] of [[left, a], [b, right]]) f.block(from, to, ledge + 0.22, ledge + 1.15, W + 0.05, W + 0.3, pale);

    // The mansard, steep brown tile, and its gables.
    const rim = kit.deck + 0.1, end = kit.top - 0.7;
    const slope = (from: number, to: number, v0: number, v1: number, x0 = from, x1 = to) => f.quad([[from, v0, foot0], [to, v0, foot0], [to, v1, end], [from, v1, end]].map((p, i) => [i === 2 ? x1 : i === 3 ? x0 : p[0], p[1], p[2]]), tile, kit.heading(f.n), [[from, 0], [to, 0], [x1, end - foot0], [x0, end - foot0]]);
    const [l2, r2] = f.ends(low + 0.25), [l3, r3] = f.ends(0.12);
    f.band(foot0 - 0.35, foot0 + 0.1, 0.1, low + 0.35, pale);
    f.block(a - 0.1, b + 0.1, foot0 - 0.35, foot0 + 0.2, low, W + 0.4, pale);
    slope(l2 - 0.05, a, low + 0.25, 0.12, l3 - 0.05, a);
    slope(b, r2 + 0.05, low + 0.25, 0.12, b, r3 + 0.05);
    slope(a, b, W + 0.2, 0.14);
    for (const [u, s] of [[a, -1], [b, 1]] as [number, 1 | -1][])
      f.quad([[u, 0, foot0], [u, W + 0.2, foot0], [u, 0.14, end], [u, 0, end]], tile, kit.heading([f.dir[0] * s, f.dir[1] * s]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    const dormer = (m: number, w: number, z: number, tall: number, out: number, paint: Paint) => {
      const head = z + tall, tip = head + w * 0.72;
      f.face([[m - w / 2, z], [m + w / 2, z], [m + w / 2, head], [m, tip], [m - w / 2, head]], out, paint);
      for (const s of [-1, 1] as const) {
        f.side(m + (s * w) / 2, 0.05, out, z, head, paint, s);
        f.quad([[m + (s * w) / 2, 0.05, head], [m + (s * w) / 2, out + 0.1, head], [m, out + 0.1, tip + 0.1], [m, 0.05, tip + 0.1]], tile, 7, [[0, 0], [1, 0], [1, 1], [0, 1]]);
        f.bar(m, tip, m + s * (w / 2 + 0.12), head - 0.1, 0.22, out, out + 0.14, pale);
      }
      const g = w * 0.56;
      if (kit.bare) f.rect(m - g / 2, m + g / 2, z + 0.7, z + tall, out + 0.02, dark);
      else f.glaze({ u: m - g / 2, w: g, lo: z + 0.7, hi: z + tall + g * 0.3, arch: g * 0.3, back: out + 0.02, sash: { cols: 2, rows: 3 } });
      f.block(m - g / 2 - 0.12, m + g / 2 + 0.12, z + 0.55, z + 0.7, out, out + 0.16, pale);
    };
    upper.forEach((u, i) => dormer(u + wide / 2, i % 2 ? 2.4 : 3.3, foot0 + 0.2, i % 2 ? 2.4 : 3.4, W + 0.3, sand));
    for (const m of [(l + a) / 2 + 0.3, (b + r) / 2 - 0.3]) dormer(m, 2.1, foot0 + 0.1, 2.2, low + 0.4, sand);
    const second = foot0 + (end - foot0) * 0.56;
    for (let i = 0; i + 1 < upper.length; i++) dormer(upper[i] + wide + pier / 2, 1.5, second, 1.4, 0.72, metal(0x6d4a36));
    f.band(end, end + 0.25, 0, 0.42, copper);
    f.band(rim - 0.3, rim, 0.05, 0.42, copper);
    const posts = Math.round(f.span / 0.95);
    for (let i = 0; i <= posts; i++) f.block((i * (f.span - 0.24)) / posts, (i * (f.span - 0.24)) / posts + 0.24, end + 0.25, rim - 0.3, 0.12, 0.36, copper);
    f.parapet(0.36, kit.top, rim, 0.3, copper, copper);
  };
  wall(north, 9);
  wall(east, 5);

  for (const f of kit.fronts) {
    if (f === south || f === jog || f === sutter || f.span < 1) continue;
    const bays = Math.max(1, Math.round(f.span / 4.4)), p = f.span / bays;
    for (let i = 0; i < n - 1; i++) f.wall(i ? h(floors[i]) : -1.3, i === n - 2 ? kit.deck + 0.05 : h(floors[i + 1]), 0.25, grey,
      i < 2 || i === n - 2 ? [] : Array.from({ length: bays }, (_, k) => ({ u: (k + 0.5) * p - 0.85, w: 1.7, lo: h(floors[i] + 0.95), hi: h(floors[i] + 2.95), back: 0.06, sash: { cols: 2, rows: 2 } })));
    f.parapet(0.25, kit.top, kit.deck + 0.05, 0.3, grey, tarred);
  }
}

/**
 * 703 Market, Central Tower: the Reid Brothers' Call Building of 1898, made
 * over by Albert Roller in 1938, when six plain storeys replaced its dome. The
 * city's survey form gives three parts one above the other, stucco piers and
 * spandrels, steel casements, notched corners on the six added storeys and a
 * plain frieze with incised ornament; the dark brown stripes are a later coat
 * of paint. How many bays there are, the shopfronts and the cream are guesses.
 * https://sfplanninggis.org/docs/DPRForms/3706001.pdf
 * https://en.wikipedia.org/wiki/Central_Tower_(San_Francisco)
 */
function central(kit: Kit) {
  const cream = stone(0xd6cbb4), pale = stone(0xded5c2), brown = stone(0x6d4f3d), dark = metal(0x2e2c2a), base = stone(0xb9ab92);
  const W = 0.95, back = 0.3, nick = 2.7, low = 0.14, frieze = kit.top - 1.6;
  const floors = stack(kit, [0, 6.4, 10.4], 19, kit.top - 1.6, []), h = levels(kit, floors), n = floors.length, added = n - 7;
  for (const f of kit.fronts) {
    const bays = 5, side = 3.1, pier = 1.15, wide = (f.span - 2 * side - (bays - 1) * pier) / bays, us = Array.from({ length: bays }, (_, i) => side + i * (wide + pier));
    const pane = (i: number): Point => [h(floors[i] + 1), h(floors[i] + 3.15)];
    // Shops, a canopy line and one tall storey over them.
    f.wall(-1.3, h(6.4), W, base, us.map((u) => ({ u: u - 0.15, w: wide + 0.3, lo: 0.35, hi: h(4.2), back, sash: { cols: 3, rows: 1, shop: true } })));
    f.band(h(4.45), h(4.85), W, W + 0.5, dark);
    f.band(h(6), h(6.4), W, W + 0.14, pale);
    f.wall(h(6.4), h(10.4), W, cream, us.map((u) => ({ u, w: wide, lo: h(7), hi: h(9.6), back, sash: { cols: 4, rows: 3, group: 2 } })));
    f.band(h(10), h(10.4), W, W + 0.14, pale);
    const run = (from: number, to: number): Hole[] => us.map((u) => {
      const panes = Array.from({ length: to - from }, (_, i) => pane(from + i));
      ladder(f, u, wide, panes, back, { cols: 4, rows: 4, group: 2 }, brown, back + 0.2);
      return { u, w: wide, lo: panes[0][0], hi: panes[panes.length - 1][1], back };
    });
    const foot = h(floors[2]), notch = h(floors[added]), rim = kit.deck + 0.15;
    f.wall(foot, notch, W, cream, run(2, added), 2.6, f.span - 2.6);
    for (const [from, to, u] of [[undefined, 2.6, 1.05], [f.span - 2.6, undefined, f.span - 2.05]] as [number | undefined, number | undefined, number][])
      for (let i = 2; i < added; i++) f.wall(h(floors[i]), h(floors[i + 1]), W, cream, [{ u, w: 1, lo: pane(i)[0], hi: pane(i)[1], back, sash: { cols: 2, rows: 4 } }], from, to);
    f.flat(0, 0, low, W, notch, pale, true, true);
    // The six storeys of 1938, a little in at the corners.
    f.wall(notch, h(frieze), W, cream, run(added, n - 1), nick, f.span - nick);
    f.wall(h(frieze), rim, W, cream, [], nick, f.span - nick);
    f.side(nick, 0, W, notch, rim, cream, -1);
    f.side(f.span - nick, 0, W, notch, rim, cream, 1);
    const [l, r] = f.ends(low);
    for (let i = added; i < n - 1; i++) for (const [from, to, u] of [[l, nick, 0.95], [f.span - nick, r, f.span - 1.95]])
      f.wall(h(floors[i]), h(floors[i + 1]), low, cream, [{ u, w: 1, lo: pane(i)[0], hi: pane(i)[1], back: 0.05, sash: { cols: 2, rows: 4 } }], from, to);
    f.wall(h(frieze), rim - 0.5, low, cream, [], l, nick);
    f.wall(h(frieze), rim - 0.5, low, cream, [], f.span - nick, r);
    // Piers as flat fins the whole height, and the frieze.
    for (const u of [side, ...us.map((x) => x + wide)]) {
      const at = u === side ? u - pier : u;
      f.block(at + 0.2, at + pier - 0.2, foot, h(frieze) + 0.15, W, W + 0.16, pale);
    }
    f.carved(nick + 0.15, f.span - nick - 0.15, h(frieze) + 0.45, h(frieze) + 1.45, W + 0.03, 0xcfc4ad, 0.9);
    for (const z of [0.25, 1.6]) f.block(nick, f.span - nick, h(frieze) + z, h(frieze) + z + 0.1, W, W + 0.1, pale);
    const mid = f.part(nick, f.span - nick);
    mid.stop = [0, 0];
    mid.parapet(W, kit.top, rim, 0.4, cream, pale);
    f.parapet(low, kit.top, rim - 0.5, 0.3, cream, pale);
  }
}

/**
 * 220 Montgomery, the Mills Building: Burnham & Root, 1892, restored and
 * extended by Willis Polk from 1907. Documented: ten storeys and 154 feet, a
 * front of carved terracotta, brick and marble, the lowest two storeys all of
 * white Inyo marble, and on Montgomery a round arch two storeys high, carved
 * with acanthus and egg and dart, on four pairs of marble Corinthian columns.
 * Guesses: the shade of the brick, how many bays there are, the tall arcade
 * and the small arches over it, and the plain rear walls.
 * https://themillsbuilding.com/about-the-building/facts-and-features
 * https://en.wikipedia.org/wiki/Mills_Building_and_Tower
 */
function mills(kit: Kit) {
  const buff = brick(0xc6b08c), clay = stone(0xcebb99), trim = stone(0xd6c6a6), marble = stone(0xdedad0), light = stone(0xe5e2da), dark = metal(0x3a342c), plain = brick(0xb09c7c), carve = 0xc6b28f;
  const W = 0.55, back = 0.1, floors = stack(kit, [0, 5.7, 10.4], 8, kit.top - 0.1, []), h = levels(kit, floors), n = floors.length, rim = kit.deck + 0.35;
  const wall = (f: Front, bays: number, gate: number) => {
    const [left, right] = f.ends(W), edge = 1.1, extra = gate ? 2.2 : 0, pitch = (f.span - 2 * edge - extra) / bays, mid = (bays - 1) / 2;
    const at = Array.from({ length: bays }, (_, i) => edge + (i + 0.5) * pitch + (gate ? (i > mid ? extra : i === mid ? extra / 2 : 0) : 0));
    const sides = at.filter((_, i) => !gate || i !== mid), c = f.span / 2, wide = pitch - 1.25;

    // Two storeys of marble.
    const g = gate / 2, spring = 9.5 - g;
    const hole = (lo: number, hi: number, arch = 0): Hole[] => (gate ? [{ u: c - g, w: gate, lo, hi, arch, back }] : []);
    f.wall(-1.3, h(5.7), W, marble, [...sides.map((x) => ({ u: x - wide / 2 - 0.1, w: wide + 0.2, lo: 0.75, hi: h(4.5), back, sash: { cols: 3, rows: 2, shop: true } })), ...hole(0.05, h(5.7))]);
    f.wall(h(5.7), h(10.4), W, marble, [...sides.flatMap((x) => [x - wide / 2, x + 0.16].map((u) => ({ u, w: wide / 2 - 0.16, lo: h(6.7), hi: h(9.2), back, sash: { cols: 1, rows: 2 } }))), ...hole(h(5.7), h(9.5), kit.bare ? 1.2 : 9.5 - Math.max(5.71, spring))]);
    f.band(-1.3, 0.75, W, W + 0.2, marble);
    const runs: Point[] = gate ? [[left, c - g - 1.35], [c + g + 1.35, right]] : [[left, right]];
    for (const [a, b] of runs) {
      f.block(a, b, h(5.15), h(5.4), W, W + 0.26, light);
      f.block(a, b, h(6.35), h(6.55), W, W + 0.18, light);
    }
    sides.forEach((x) => {
      f.block(x - wide / 2 - 0.1, x + wide / 2 + 0.1, h(3.3), h(3.5), back, back + 0.2, dark);
      f.block(x - 0.12, x + 0.12, h(6.7), h(9.2), W, W + 0.12, light);
      f.block(x - wide / 2 - 0.12, x + wide / 2 + 0.12, h(9.2), h(9.5), W, W + 0.14, light);
    });
    for (const x of [edge - 0.05, ...at.map((x, i) => x + pitch / 2 + (gate && i === mid ? extra / 2 : 0))]) {
      if (gate && Math.abs(x - c) < g + 1.6) continue;
      const [a, b] = [Math.max(left, x - 0.42), Math.min(right, x + 0.42)];
      f.block(a, b, 0.75, h(9.6), W, W + 0.16, marble);
      f.block(a - 0.06, b + 0.06, h(4.75), h(5.15), W, W + 0.28, light);
    }
    f.carved(left, right, h(9.65), h(10.1), W + 0.05, 0xd9d5ca, 0.45);
    f.band(h(10.1), h(10.4), W, W + 0.42, light);
    if (gate) {
      f.glaze({ u: c - g, w: gate, lo: 0.05, hi: h(9.5), arch: g, back, sash: { cols: 6, rows: 5, shop: true } });
      f.block(c - g, c + g, h(3.5), h(4), back, back + 0.3, dark);
      for (const k of [-0.34, 0.34]) f.block(c + k * gate - 0.07, c + k * gate + 0.07, 0.05, h(3.5), back, back + 0.24, dark);
      if (!kit.bare) {
        [0, 1, 2].forEach((k) => archivolt(f, c, spring, g + k * 0.42, g + k * 0.42 + 0.4, W, 0.16 + k * 0.2, k === 1 ? { hex: 0xd6d2c6, skin: "carved" } : light, Math.PI / 2, 16));
        boss(f, c, 9.5 + 0.55, 0.5, W + 0.5, 0.16, light);
      }
      for (const s of [-1, 1]) {
        const [a, b] = [c + s * (g + 0.02), c + s * (g + 1.3)].sort((p, q) => p - q);
        f.block(a, b, 0, 0.9, W, W + 1.05, light);
        // Four pairs of columns: two abreast, one pair before the other.
        for (const u of [a + 0.33, b - 0.33]) {
          for (const v of [W + 0.1, W + 0.66]) {
            column(f, u, 0.21, 0.9, h(spring - 0.85), v, light, 0.18);
            column(f, u, 0.2, h(spring - 0.85), h(spring - 0.25), v, { hex: 0xd9d5ca, skin: "carved" }, 0.34);
          }
        }
        f.block(a - 0.06, b + 0.06, h(spring - 0.25), h(spring + 0.05), W, W + 1.1, light);
      }
    }

    // One storey of pairs, an arcade over it, small arches, and the attic.
    const pairs = (i: number, arch = 0): Hole[] => at.flatMap((x) => [x - wide / 2, x + 0.18].map((u) => ({ u, w: wide / 2 - 0.18, lo: h(floors[i] + 1), hi: h(floors[i] + 3.15), arch, back: 0.2, sash: { cols: 1, rows: 2 } })));
    f.wall(h(floors[2]), h(floors[3]), W, buff, pairs(2));
    f.band(h(floors[3]) - 0.35, h(floors[3]), W, W + 0.2, clay);
    const from = 3, to = n - 3, w = wide + 0.1;
    const head = h(floors[to - 1] + 3.45), first = h(floors[from] + 0.95);
    f.wall(h(floors[from]), h(floors[to]), W, buff, at.map((x) => ({ u: x - w / 2, w, lo: first, hi: head, arch: w / 2, back })));
    for (const x of at) {
      for (let i = from; i < to; i++) {
        const last = i === to - 1, lo = h(floors[i] + 0.95), hi = last ? head : h(floors[i] + 3.2);
        f.glaze({ u: x - w / 2, w, lo, hi, arch: last ? w / 2 : 0, back, sash: { cols: 4, rows: 2, group: 2 } });
        if (i === from) continue;
        f.block(x - w / 2, x + w / 2, h(floors[i - 1] + 3.2), lo, back, back + 0.16, clay);
        for (const e of [-1, 1]) f.rect(x + e * w / 4 - w / 5, x + e * w / 4 + w / 5, h(floors[i - 1] + 3.42), lo - 0.24, back + 0.2, trim);
      }
      f.block(x - 0.13, x + 0.13, first, head - 1.2, back, back + 0.26, clay);
      if (!kit.bare) archivolt(f, x, head - w / 2, w / 2, w / 2 + 0.34, W, 0.14, clay);
      f.block(x - pitch / 2 + 0.28, x - pitch / 2 + 0.97 - 0.3, h(floors[from]) + 0.3, head - w / 2 - 0.5, W, W + 0.12, buff);
      for (const e of [x - w / 2 - 0.34, x + w / 2]) f.block(e, e + 0.34, head - w / 2 - 0.45, head - w / 2, W, W + 0.2, clay);
    }
    f.band(h(floors[to]) - 0.25, h(floors[to]) + 0.05, W, W + 0.24, clay);
    const thirds = (i: number, tall: number, arch: number): Hole[] => at.flatMap((x) => [-1, 0, 1].map((k) => ({ u: x + (k * wide) / 3 - wide / 6 + 0.13, w: wide / 3 - 0.26, lo: h(floors[i] + 0.95), hi: h(floors[i] + tall), arch, back: 0.2, sash: { cols: 1, rows: 2 } })));
    const arch = wide / 6 - 0.131;
    f.wall(h(floors[to]), h(floors[to + 1]), W, buff, thirds(to, 3.1, arch));
    for (const x of at) f.block(x - wide / 2 - 0.1, x + wide / 2 + 0.1, h(floors[to] + 0.75), h(floors[to] + 0.95), W, W + 0.14, clay);
    f.carved(left, right, h(floors[to + 1]) - 0.55, h(floors[to + 1]) - 0.05, W + 0.05, carve, 0.5);
    f.band(h(floors[to + 1]) - 0.05, h(floors[to + 1]) + 0.2, W, W + 0.24, clay);
    f.wall(h(floors[to + 1]), rim, W, buff, thirds(to + 1, 2.45, 0));
    const eave = h(floors[to + 1] + 2.75), k = (e: number) => eave + e * (rim - eave);
    f.carved(left, right, k(0), k(0.34), W + 0.06, carve, 0.8);
    teeth(f, left - 0.1, right + 0.1, 0.72, 0.34, k(0.36), k(0.56), W, W + 0.62, clay);
    f.band(k(0.56), k(0.74), W, W + 0.85, clay);
    f.band(k(0.74), k(0.94), W, W + 1.1, clay);
    f.parapet(W + 0.1, kit.top, rim, 0.6, clay, tarred);
  };
  const west = kit.fronts.find((f) => f.faces(261, 8) && f.span > 30)!, south = kit.fronts.find((f) => f.faces(171, 8) && f.span > 40)!;
  kit.square([west, south], W);
  wall(west, 11, 5.4);
  // The outline has a lug at the far corner, too short for a front of its own.
  kit.solid(west, [-2.8, 0], [-3.1, W - 0.03], -1.3, h(10.4), marble);
  kit.solid(west, [-2.8, 0], [-3.1, W - 0.03], h(10.4), rim, buff, clay);
  wall(south, 15, 0);
  for (const f of kit.fronts) {
    if (f === west || f === south) continue;
    const bays = Math.floor(f.span / 3.9), p = f.span / Math.max(1, bays);
    for (let i = 0; i < n - 1; i++) f.wall(i ? h(floors[i]) : -1.3, i === n - 2 ? kit.deck + 0.1 : h(floors[i + 1]), 0.28, plain,
      i < 2 || bays < 1 ? [] : Array.from({ length: bays }, (_, k) => ({ u: (k + 0.5) * p - 0.75, w: 1.5, lo: h(floors[i] + 1), hi: h(floors[i] + 3), back: 0.08, sash: { cols: 2, rows: 2 } })));
    f.parapet(0.28, kit.top, kit.deck + 0.1, 0.35, plain, tarred);
  }
}

/**
 * 300 Montgomery, the old Bank of America: George Kelham's American National
 * Bank of 1922 on California Street, doubled in 1941 by L. J. Hendy and refaced
 * whole in terracotta. The city's 2013 permit file has measured elevations of
 * Montgomery and California Streets and photographs of all three corners:
 * a granite foot with giant Ionic columns, thirteen and four of them on
 * Montgomery either side of an open entrance and four across a porch on
 * California; twenty and five windows a floor in sunk strips over fluted
 * panels; two cornices and a plain attic. Pine Street was not drawn, so its
 * bays follow the others; the rear walls and the shades are guesses. The map
 * is five metres taller than the drawings, which are stretched to match.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2012.1440H.pdf
 */
function americanBank(kit: Kit) {
  const clay = stone(0xc9c4b7), pale = stone(0xd4cfc3), granite = stone(0xb8b4aa), flute = stone(0xb3ada0), dark = metal(0x2f2d2b), plain = stone(0xb0aa9c);
  const s = kit.top / 52.9, floors = stack(kit, [0, 7, 13.75, 18].map((z) => z * s), 8, 44.9 * s, [kit.top]), h = levels(kit, floors), H = (z: number) => h(z * s), n = floors.length;
  const W = 0.95, deep = 0.12, sunk = W - 0.3, rim = kit.deck + 0.25;

  /** Places are shares of the front's length, left to right. */
  const wall = (f: Front, lines: number[], width: number, porches: { from: number; to: number; columns: number[]; doors: boolean }[], beam: Point, gate?: Point) => {
    const [left, right] = f.ends(W), x = (e: number) => e * f.span, w = width, us = lines.map((e) => x(e) - w / 2), r = 0.56;
    // Granite, open behind the columns.
    const openings = [...porches.map((p) => [x(p.from), x(p.to)]), ...(gate ? [[x(gate[0]), x(gate[1])]] : [])].sort((a, b) => a[0] - b[0]);
    f.wall(-1.3, H(11.7), W, granite, openings.map(([a, b]) => ({ u: a, w: b - a, lo: 0.06, hi: H(11.7), back: deep })));
    for (const { from, to, columns, doors } of porches) {
      const at = columns.map(x), [a, b] = [x(from), x(to)], half = r + 0.12;
      const glass = at.slice(1).map((u, i) => [at[i] + half, u - half] as Point);
      const sill = doors ? 0.08 : 3.2, head = doors ? 10.5 : 11.55;
      f.wall(0.06, H(11.7), deep + 0.14, granite, glass.map(([p, q]) => ({ u: p, w: q - p, lo: doors ? sill : H(sill), hi: H(head), back: deep, sash: { cols: doors ? 2 : 4, rows: 5, shop: true } })), a, b);
      if (doors) for (const [p, q] of glass) for (const z of [2.6, 4.1, 7]) f.block(p, q, H(z), H(z) + 0.22, deep, deep + 0.22, dark);
      f.block(a, b, 0, 0.22, deep, W + 0.5, granite);
      for (const u of at) {
        const v = W - 0.4;
        f.block(u - 0.78, u + 0.78, 0.22, 0.5, deep, W + 0.42, pale);
        column(f, u, 0.72, 0.5, H(0.98), v, pale, 0.58);
        column(f, u, r, H(0.98), H(10.95), v, pale, r * 0.86, 8);
        f.block(u - 0.62, u + 0.62, H(10.95), H(11.42), deep, v + 0.62, pale);
        // The scrolls either side of an Ionic capital.
        for (const side of [-1, 1]) boss(f, u + side * 0.62, H(11.16), 0.32, v + 0.6, 0.1, pale);
        f.block(u - 0.72, u + 0.72, H(11.42), H(11.7), deep, v + 0.68, pale);
      }
    }
    if (gate) {
      const [a, b] = [x(gate[0]), x(gate[1])];
      f.glaze({ u: a, w: b - a, lo: 0.06, hi: H(11.7), back: deep, sash: { cols: 5, rows: 4, shop: true } });
      for (const z of [2.7, 6.4]) f.block(a, b, H(z), H(z) + 0.4, deep, deep + 0.3, dark);
    }
    // Joints in the end piers.
    for (let i = 1; i < 11; i++) for (const [p, q] of [[left, openings[0][0] - 0.3], [openings[openings.length - 1][1] + 0.3, right]]) f.block(p, q, H(1.02 * i), H(1.02 * i + 0.94), W, W + 0.06, granite);
    f.band(-1.3, 0.55, W, W + 0.16, granite);

    // The beam the columns carry, and the second floor over it.
    const [ba, bb] = [x(beam[0]), x(beam[1])];
    f.wall(H(11.7), H(13.76), W, granite);
    f.block(ba, bb, H(11.7), H(12.95), W, W + 0.3, pale);
    f.block(ba - 0.1, bb + 0.1, H(12.35), H(12.45), W, W + 0.38, pale);
    teeth(f, ba - 0.1, bb + 0.1, 0.62, 0.3, H(12.95), H(13.2), W, W + 0.6, pale);
    f.block(ba - 0.45, bb + 0.45, H(13.2), H(13.5), W, W + 0.95, pale);
    f.block(ba - 0.6, bb + 0.6, H(13.5), H(13.76), W, W + 1.15, pale);
    f.wall(H(13.76), H(18), W, granite, us.map((u) => ({ u, w, lo: H(14.45), hi: H(16.5), back: 0.4, sash: { cols: 1, rows: 1 } })));
    f.band(H(16.95), H(17.15), W, W + 0.14, pale);
    f.carved(left, right, H(17.17), H(17.6), W + 0.04, 0xcbc6ba, 0.55);
    f.band(H(17.62), H(18), W, W + 0.45, pale);

    // Eight storeys: windows and fluted panels in strips, sunk between piers.
    const strip = w + 0.7, shaft: Point = [h(floors[3]), h(floors[n - 2])];
    f.wall(shaft[0], shaft[1], W, clay, us.map((u) => ({ u: u - 0.35, w: strip, lo: shaft[0], hi: shaft[1] - 0.5, back: sunk })));
    for (const u of us) {
      const panes = Array.from({ length: n - 5 }, (_, i) => [h(floors[i + 3] + 0.62 * s), h(floors[i + 3] + 2.62 * s)] as Point);
      f.wall(shaft[0], shaft[1] - 0.5, sunk, clay, [{ u, w, lo: panes[0][0], hi: panes[panes.length - 1][1], back: 0.3 }], u - 0.35, u + w + 0.35);
      ladder(f, u, w, panes, 0.3, { cols: 1, rows: 1 }, flute, sunk - 0.1);
      for (const [i, [lo]] of panes.entries()) if (i) {
        for (let k = 0; k < 4; k++) f.rect(u + (k + 0.3) * (w / 4), u + (k + 0.7) * (w / 4), panes[i - 1][1] + 0.18, lo - 0.18, sunk - 0.07, pale);
        f.block(u - 0.04, u + w + 0.04, lo - 0.14, lo, 0.3, sunk + 0.06, pale);
      }
    }
    f.band(shaft[1] - 0.42, shaft[1], W, W + 0.28, pale);
    const attic = h(floors[n - 2]), top = h(floors[n - 1]), A = (z: number) => attic + ((z - 44.9) / 8) * (top - attic);
    f.wall(attic, A(46.3), W, clay);
    teeth(f, left - 0.2, right + 0.2, 0.7, 0.32, A(45.35), A(45.62), W, W + 0.5, pale);
    f.band(A(45.62), A(45.95), W, W + 0.7, pale);
    f.band(A(45.95), A(46.3), W, W + 0.95, pale);
    const V = W - 0.25;
    f.wall(A(46.3), rim, V, clay, us.map((u) => ({ u, w, lo: A(47.75), hi: A(49.95), back: 0.25, sash: { cols: 2, rows: 3 } })));
    for (const u of us) {
      for (const k of [u - 0.26, u + w]) f.block(k, k + 0.26, A(46.4), A(50.2), V, V + 0.12, pale);
      f.block(u - 0.26, u + w + 0.26, A(50.2), A(50.45), V, V + 0.16, pale);
    }
    f.band(A(51), A(51.15), V, V + 0.14, pale);
    f.band(A(52.05), A(52.3), V, V + 0.2, pale);
    f.parapet(V, kit.top, rim, 0.5, clay, pale);
  };

  const long = kit.fronts.filter((f) => f.faces(261, 8)).sort((a, b) => b.span - a.span)[0];
  const pine = kit.fronts.find((f) => f.faces(171, 8) && f.span > 30)!, california = kit.fronts.filter((f) => f.faces(351, 8) && Math.hypot(f.at(f.span, 0, 0)[0] - long.a[0], f.at(f.span, 0, 0)[1] - long.a[1]) < 3)[0];
  kit.square([california, long, pine], W);
  const run = (from: number, count: number, step: number) => Array.from({ length: count }, (_, i) => from + i * step), M = 1744;
  wall(long, run(77.5 / M, 20, 82.7 / M), 1.65, [
    { from: 92 / M, to: 1136 / M, columns: run(118 / M, 13, 82.75 / M), doors: false },
    { from: 1335 / M, to: 1637 / M, columns: run(1359 / M, 4, 82.7 / M), doors: true },
  ], [57 / M, 1669 / M], [1170 / M, 1301 / M]);
  wall(california, run(85 / 568, 5, 99.5 / 568), 1.5, [{ from: 109 / 568, to: 459 / 568, columns: run(137 / 568, 4, 98 / 568), doors: true }], [73 / 568, 495 / 568]);
  wall(pine, run(0.075, 9, 0.85 / 8), 1.65, [{ from: 0.13, to: 0.87, columns: run(0.075 + 0.85 / 16, 8, 0.85 / 8), doors: false }], [0.09, 0.91]);
  // The shield over California Street.
  const c = california.span / 2;
  california.block(c - 0.5, c + 0.5, H(16.9), H(18.3), W, W + 0.62, pale);
  boss(california, c, H(17.6), 0.62, W + 0.62, 0.14, pale);
  for (const side of [-1, 1]) boss(california, c + side * 0.72, H(17.3), 0.32, W + 0.5, 0.12, pale);

  for (const f of kit.fronts) {
    if (f === long || f === pine || f === california) continue;
    const bays = f.span > 6 ? Math.floor(f.span / 4.2) : 0, p = f.span / Math.max(1, bays);
    for (let i = 0; i < n - 1; i++) f.wall(i ? h(floors[i]) : -1.3, i === n - 2 ? kit.deck + 0.1 : h(floors[i + 1]), 0.28, plain,
      i < 2 ? [] : Array.from({ length: bays }, (_, k) => ({ u: (k + 0.5) * p - 0.8, w: 1.6, lo: h(floors[i] + 0.8 * s), hi: h(floors[i] + 2.7 * s), back: 0.06, sash: { cols: 2, rows: 2 } })));
    f.parapet(0.28, kit.top, kit.deck + 0.1, 0.35, plain, tarred);
  }
}

export const towers: Record<string, Design> = {
  "b-111-sutter-st": { floors: 23, build: dulin },
  "b-703-market-st": { floors: 21, build: central },
  "b-220-montgomery-st": { floors: 10, build: mills },
  "b-300-montgomery-st": { floors: 12, build: americanBank },
};
