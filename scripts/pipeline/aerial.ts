import { readFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";

export async function aerial(
  x: number,
  y: number,
  zoom: number,
  width: number,
  height: number,
  file?: string,
) {
  // The export API takes EPSG:3857 metres. Align pixel edges exactly with
  // MapLibre's 512 px Web Mercator grid so adjacent sheets register.
  const half = Math.PI * 6378137;
  const span = (2 * half) / 2 ** zoom;
  const west = x * span - half;
  const north = half - y * span;
  const bounds = [
    west,
    north - (height * span) / 512,
    west + (width * span) / 512,
    north,
  ];
  const url = new URL(
    "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export",
  );
  url.search = new URLSearchParams({
    bbox: bounds.map((v) => v.toFixed(3)).join(","),
    bboxSR: "3857",
    imageSR: "3857",
    size: width + "," + height,
    format: "jpg",
    f: "image",
  }).toString();
  async function download() {
    const response = await fetch(url);
    if (!response.ok) throw Error(response.statusText);
    return Buffer.from(await response.arrayBuffer());
  }
  const image = file ? readFileSync(file) : await download();
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== width || info.height !== height || info.channels !== 3)
    throw Error("Unexpected aerial image size");
  return data;
}

export async function writeTiles(
  name: string,
  x0: number,
  y0: number,
  width: number,
  height: number,
  pixels: Buffer,
  options: sharp.WebpOptions,
) {
  const image = sharp(pixels, { raw: { width, height, channels: 4 } });
  for (let x = 0; x < width; x += 512) {
    const dir = "public/" + name + "/" + (x0 + x / 512);
    mkdirSync(dir, { recursive: true });
    for (let y = 0; y < height; y += 512) {
      await image
        .clone()
        .extract({ left: x, top: y, width: 512, height: 512 })
        .webp(options)
        .toFile(dir + "/" + (y0 + y / 512) + ".webp");
    }
  }
}
