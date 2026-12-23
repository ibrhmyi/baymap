import { base } from "./catalog";
import tiles from "../../public/data/sf/pavement/index.json";

// Sidewalks and painted crossings join the neighborhood mesh at street
// scale. Each 2 km tile has five shorts per strip: endpoints in decimetres
// relative to the tile, then signed width in cm. Codes 0 and 1 denote
// continental and parallel-line crossings respectively.
export function sidewalks(refresh: () => void) {
  const controller = new AbortController();
  const cache = new Map<string, Int16Array | null>();
  function load(key: string) {
    cache.set(key, null);
    fetch(base + "/data/sf/pavement/" + key + ".bin", {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw Error(response.statusText);
        return response.arrayBuffer();
      })
      .then((buffer) => {
        if (controller.signal.aborted) return;
        if (!buffer.byteLength || buffer.byteLength % 10)
          throw Error("Invalid pavement tile");
        cache.set(key, new Int16Array(buffer));
        refresh();
      })
      .catch(() => cache.delete(key));
  }

  function draw(
    vertices: number[],
    cx: number,
    cy: number,
    radius: number,
    ground: (x: number, y: number) => number,
  ) {
    const reach = Math.min(radius, 300);
    for (const key of tiles) {
      const [x, y] = key.split("_").map((v) => Number(v) * 2000);
      if (
        Math.abs(cx - x - 1000) > reach + 1250 ||
        Math.abs(cy - y - 1000) > reach + 1250
      )
        continue;
      if (!cache.has(key)) load(key);
      const data = cache.get(key);
      if (!data) continue;
      for (let i = 0; i < data.length; i += 5) {
        const ax = x + data[i] * 0.1,
          ay = y + data[i + 1] * 0.1;
        const bx = x + data[i + 2] * 0.1,
          by = y + data[i + 3] * 0.1;
        if (
          Math.min(ax, bx) > cx + reach ||
          Math.max(ax, bx) < cx - reach ||
          Math.min(ay, by) > cy + reach ||
          Math.max(ay, by) < cy - reach
        )
          continue;
        const width = data[i + 4] * 0.01;
        const crossing = width === 0 || width === 0.01;
        const length = Math.hypot(bx - ax, by - ay);
        if (length < 0.1) continue;
        const dx = (bx - ax) / length,
          dy = (by - ay) / length;
        const steps = Math.ceil(length / 5);
        const sign = width < 0 ? -1 : 1;
        const outer = crossing ? -1.65 : 0;
        const inner = crossing ? 1.65 : Math.abs(width);
        const material = crossing ? -9 : -8;
        const seed = crossing ? data[i + 4] : Math.floor(ax + ay);
        function edge(index: number) {
          const u = (index * length) / steps;
          const x0 = ax + u * dx,
            y0 = ay + u * dy;
          function point(v: number) {
            const x = x0 - sign * dy * v,
              y = y0 + sign * dx * v;
            return [
              x,
              y,
              ground(x, y) + (crossing ? 0.08 : 0.2),
              u,
              v,
              seed,
              material,
              0,
            ];
          }
          const curb = point(outer);
          const foot = curb.slice();
          foot[2] -= 0.36;
          foot[4] = -0.8;
          return { curb, foot, back: point(inner) };
        }
        let a = edge(0);
        for (let j = 1; j <= steps; j++) {
          const b = edge(j);
          vertices.push(
            ...a.curb,
            ...b.curb,
            ...b.back,
            ...b.back,
            ...a.back,
            ...a.curb,
          );
          if (!crossing)
            vertices.push(
              ...a.foot,
              ...b.foot,
              ...b.curb,
              ...b.curb,
              ...a.curb,
              ...a.foot,
            );
          a = b;
        }
      }
    }
  }
  return { draw, destroy: () => controller.abort() };
}
