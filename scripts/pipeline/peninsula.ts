// Dusk colour and relief for San Francisco and the Marin Headlands. Run
// after terrain.ts. The six-by-six z13 mosaic matches the terrain bounds.
import { aerial, writeTiles } from "./aerial";
import sharp from "sharp";

const x0 = 1307;
const y0 = 3164;
const side = 6;
const size = side * 512;

async function elevation() {
  const heights = new Float32Array(size * size);
  for (let x = 0; x < side; x++) {
    for (let y = 0; y < side; y++) {
      const tile = "public/terrain/13/" + (x0 + x) + "/" + (y0 + y) + ".webp";
      const rgb = await sharp(tile).removeAlpha().raw().toBuffer();
      // Each terrarium sample covers two by two aerial pixels.
      for (let i = 0; i < 256 * 256; i++) {
        const m =
          (rgb[3 * i] - 128) * 256 + rgb[3 * i + 1] + rgb[3 * i + 2] / 256;
        const k =
          (y * 512 + 2 * Math.floor(i / 256)) * size + x * 512 + 2 * (i % 256);
        heights[k] =
          heights[k + 1] =
          heights[k + size] =
          heights[k + size + 1] =
            m;
      }
    }
  }
  return heights;
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

async function run() {
  const data = await aerial(x0, y0, 13, size, size, process.argv[2]);
  const h = await elevation();
  const pixels = Buffer.alloc(size * size * 4);
  for (let i = size * 3; i < h.length - size * 3; i++) {
    const x = i % size;
    const y = Math.floor(i / size);
    // Fade the edge of the surveyed area into the distant headlands.
    const edge = clamp(Math.min(x, y, size - x, size - y) / 125);
    if (h[i] <= 0 || x < 3 || x >= size - 3) continue;
    const r = data[i * 3],
      g = data[i * 3 + 1],
      b = data[i * 3 + 2];
    if (Math.min(r, g, b) > 250) continue;
    const green = clamp((g - b - 3) / 25) * clamp((g - r + 18) / 24);
    const slope =
      h[i + 3] - h[i - 3] + 0.72 * (h[i - 3 * size] - h[i + 3 * size]);
    const sun = clamp(0.5 + slope / 37);
    const wild = clamp((h[i] - 15) / 95);
    const luminance = (r + g + b) / 3;
    const warmth = (0.33 + 0.67 * sun) * (0.27 + 0.13 * wild);
    pixels[4 * i] = 7 + r * warmth * (1 - 0.34 * green);
    pixels[4 * i + 1] = 12 + g * (warmth + green * 0.135);
    pixels[4 * i + 2] = 19 + (0.24 + sun * 0.08) * b;
    const terrain = Math.max(green, wild * 0.8);
    pixels[4 * i + 3] =
      255 *
      edge *
      clamp(h[i] / 4) *
      (0.38 + 0.62 * terrain) *
      (1 - 0.4 * clamp((luminance - 160) / 80));
  }
  await writeTiles("peninsula", x0, y0, size, size, pixels, {
    quality: 84,
    alphaQuality: 55,
  });
}
void run();
