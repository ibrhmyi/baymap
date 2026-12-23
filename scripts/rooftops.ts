import sharp from "sharp";
import { catalog } from "../src/lib/static";
import { writeFile } from "node:fs/promises";
import { rooftopLayout } from "./roofPlacement";

// Pack the existing local marks once. The map can upload one texture without
// requesting hundreds of individual files or rebuilding mipmaps on each load.
async function render() {
  const { slots, plan } = rooftopLayout(catalog.sites);
  const { grid } = plan;
  const size = 96;
  const tiles: sharp.OverlayOptions[] = [];
  for (const [id, index] of slots) {
    const org = catalog.organizations.get(id)!;
    const input = org.logo
      ? await sharp("public" + org.logo.replace(/\.webp$/, "@2x.webp"))
          .resize(size, size)
          .png()
          .toBuffer()
      : Buffer.from(`<svg width="96" height="96" xmlns="http://www.w3.org/2000/svg">
          <rect width="96" height="96" fill="#202d42"/>
          <text x="48" y="65" text-anchor="middle" fill="white" font-size="48">${id[0].toUpperCase()}</text>
        </svg>`);
    tiles.push({
      input,
      left: (index % grid) * size,
      top: Math.floor(index / grid) * size,
    });
  }
  await sharp({
    create: {
      width: grid * size,
      height: grid * size,
      channels: 3,
      background: "#202d42",
    },
  })
    .composite(tiles)
    .webp({ quality: 92, smartSubsample: true })
    .toFile("public/data/sf/rooftops.webp");
  await writeFile("public/data/sf/rooftops.json", JSON.stringify(plan));
  console.log(slots.size, "rooftop marks");
}

void render();
