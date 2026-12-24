import type { Design } from "./oldDesigns";
import type { Kit } from "./oldFronts";
import { metal, stone, tarred } from "./oldPaint";

/**
 * The SPUR Urban Center, 654 Mission Street, Pfau Long Architecture, 2009:
 * four floors on a lot 40 feet wide. Known: a flat front, nearly all of it
 * glass; a wall of clear glass two storeys high before the exhibition; over
 * it aluminum louvers that throw back the sun; next to the main entrance a
 * bar of translucent glass, 12 feet wide, that rises 53 feet to the roof and
 * hides the stairs; masonry walls on the lot lines. Guesses: the bar stands on
 * the left, the spacing of louvers and mullions, the shades. The terrace of
 * the top floor over the street is not drawn: the map's walls go straight up.
 * https://www.spur.org/about/about-urban-center/architecture
 * https://www.nibbi.com/projects/spur-urban-center/
 * https://www.sfgate.com/bayarea/article/place-glass-space-meant-to-spur-imagination-3220294.php
 */
function spur(kit: Kit) {
  const alu = metal(0xb9bfc2), dark = metal(0x34393c), milk = metal(0x9fb0ae), seam = metal(0x6f7d7c), render = stone(0xa9a59b);
  const W = 0.6, S = kit.storey, rim = kit.deck + 0.55;
  for (const f of kit.fronts) {
    if (!f.faces(135)) {
      f.wall(-1.3, rim, W, render);
      f.parapet(W, kit.top, rim, 0.4, render, tarred);
      continue;
    }
    const [left, right] = f.ends(W), bar = left + 3.66, door = bar + 1.15, top = rim;
    // The bar of translucent glass, in tall sheets.
    f.rect(left, bar, -1.3, top, W + 0.1, milk);
    f.side(bar, 0, W + 0.1, -1.3, top, milk, 1);
    for (let k = 1; k < 3; k++) f.rect(left + k * 1.22 - 0.02, left + k * 1.22 + 0.02, 0, top, W + 0.15, seam);
    for (let k = 0; k < 9; k++) f.rect(left, bar, 0.1 + k * 2.03, 0.14 + k * 2.03, W + 0.15, seam);
    // The exhibition behind glass two storeys high; the entrance beside the bar.
    const tall = 2 * S - 0.3, wide = right - 0.2 - (door + 1.25);
    f.wall(-1.3, 2 * S, W, dark, [
      { u: door - 0.95, w: 1.9, lo: 0, hi: 2.6, back: 0.32, sash: { cols: 2, rows: 1, shop: true } },
      { u: door + 1.25, w: wide, lo: 0.12, hi: tall, back: 0.36, sash: { cols: 5, rows: 3, shop: true } },
    ], bar, right);
    f.glaze({ u: door - 0.95, w: 1.9, lo: 3, hi: tall, back: W + 0.05, sash: { cols: 1, rows: 2, shop: true } });
    f.block(door - 1.15, door + 1.3, 2.62, 2.8, W, W + 1.1, alu);
    // Two floors of offices behind the louvers.
    for (const k of [2, 3])
      f.wall(k * S, k === 3 ? rim : 3 * S, W, dark, [{ u: bar + 0.15, w: right - bar - 0.35, lo: k * S + 0.35, hi: (k + 1) * S - 0.35, back: 0.36, sash: { cols: 6, rows: 1 } }], bar, right);
    for (let z = 2 * S + 0.1; z < 4 * S - 0.1; z += 0.4) f.block(bar + 0.12, right - 0.05, z, z + 0.07, W + 0.3, W + 0.62, alu);
    for (let k = 0; k <= 4; k++) {
      const u = bar + 0.12 + (k / 4) * (right - bar - 0.26);
      f.block(u, u + 0.09, 2 * S, 4 * S, W, W + 0.34, alu);
    }
    f.block(bar, right, rim - 0.35, rim, W, W + 0.12, alu);
    f.parapet(W, kit.top, rim, 0.4, dark, alu);
  }
}

export const centers: Record<string, Design> = { "b-654-mission-st": { floors: 4, build: spur } };
