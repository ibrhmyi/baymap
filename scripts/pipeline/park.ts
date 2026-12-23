// Golden Gate Park, USDA/USGS National Map orthoimagery. Recolour the
// trails, meadows and woods for dusk.
// Seven by two z15 tiles on the same Web Mercator grid as the terrain.
import { aerial, writeTiles } from "./aerial";
import sharp from "sharp";

const width = 3584;
const height = 1024;
const tileX = 5232;
const tileY = 12665;

function dusk(data: Buffer, mask: Buffer) {
  const pixels = Buffer.alloc(mask.length * 4);
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const foliage = Math.max(0, Math.min(1, (g - b - 9) / 32));
    pixels[i * 4] = 7 + r * (0.19 - 0.09 * foliage);
    pixels[i * 4 + 1] = 10 + g * (0.19 + 0.16 * foliage);
    pixels[i * 4 + 2] = 14 + b * 0.23;
    pixels[i * 4 + 3] = mask[i];
  }

  return pixels;
}

async function park() {
  const data = await aerial(tileX, tileY, 15, width, height, process.argv[2]);
  // Clip along Fulton, Lincoln, Stanyan and the Great Highway. Feather
  // the park edges so the aerial blends into the vector street grid.
  const outline =
    '<svg width="3584" height="1024" viewBox="0 0 1792 512"><polygon points="199,237 1246,180 1512,139 1551,383 1440,395 1386,386 217,452" fill="white"/></svg>';
  const mask = await sharp(Buffer.from(outline))
    .blur(6)
    .extractChannel("alpha")
    .raw()
    .toBuffer();
  const pixels = dusk(data, mask);
  await writeTiles("park", tileX, tileY, width, height, pixels, {
    quality: 86,
  });
  for (const square of squares) {
    await addSquare(square);
  }
}

// Trace just the public gardens at z16 (94 cm/px). Surrounding offices
// postdate the imagery, especially on the former Mission Bay rail yards.
const squares = [
  {
    // Alcatraz gardens, the parade ground and the switchbacks up to the
    // cellhouse. Trace the shore from the OpenStreetMap ocean ring.
    name: "alcatraz",
    x: 10481, y: 25318, height: 1024, width: 1024,
    paths: [
      "480,563 442,524 400,520 379,500 342,480 282,428 218,398 192,374 161,374 125,372 104,367 81,367 50,390 50,406 76,437 94,445 105,464 122,515 152,561 148,568 155,575 172,580 182,582 210,584 224,594 222,627 260,653 294,667 320,704 332,707 404,752 461,752 505,737 535,667 520,624 494,589",
    ],
  },
  {
    name: "alamo",
    x: 10479, y: 25330, height: 512,
    paths: ["70,275 355,236 385,434 100,476"],
  },
  {
    name: "pioneer",
    x: 10484, y: 25324, height: 512,
    paths: ["270,262 327,231 400,210 404,355 368,407 325,427 281,361"],
  },
  {
    name: "civic",
    x: 10482, y: 25329, height: 1024,
    paths: ["204,419 325,402 346,583 231,601"],
  },
  {
    name: "mission-bay",
    x: 10487, y: 25331, height: 1024,
    paths: ["360,463 490,456 491,502 364,506", "46,773 189,771 195,844 49,858"],
  },
];

// Trace the switchbacks, perimeter walk and Parade Ground from the
// USGS orthophoto. The narrow paths disappear in the downsampled raster.
async function islandPaths() {
  const overlay = `<svg width="1024" height="1024">
    <g stroke="white" stroke-linejoin="round" stroke-linecap="round" fill="none">
      <path stroke-width="5" d="M74 399L108 425L141 493L167 538L180 568L229 577L240 630L298 650L325 695L366 699L403 732Q461 743 502 695L487 654L433 599L391 548L337 511L297 465L239 435L214 433L174 405L133 414L108 425"/>
      <path stroke-width="3.5" d="M433 599L387 644L355 644L319 628L363 626L384 611L378 592L329 536L297 517L283 495L251 472L234 474L246 513L214 520L193 537L229 577L278 607L319 628M387 644L366 699M433 599L460 671L451 728M214 433L226 460M251 472L239 435"/>
      <path stroke-width="2" d="M298 650L265 601M403 732L427 726L451 728M319 628L339 656L370 662M355 644L370 662M229 577L248 555L273 572"/>
    </g>
  </svg>`;
  return sharp(Buffer.from(overlay)).extractChannel("alpha").raw().toBuffer();
}

async function addSquare(
  {name, x, y, height, paths, width = 512}: typeof squares[number],
) {
  const data = await aerial(x, y, 16, width, height);
  const outline = paths
    .map(points => '<polygon points="' + points + '" fill="white"/>')
    .join("");
  const mask = await sharp(Buffer.from(
    '<svg width="' + width + '" height="' + height + '">' + outline + '</svg>',
  )).blur(3).extractChannel("alpha").raw().toBuffer();
  const pixels = dusk(data, mask);
  if (name === "alcatraz") {
    // There is no street lighting on most of the island. Pick out the
    // pale concrete paths and weathered rock against the garden canopy.
    const paths = await islandPaths();
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      const r = data[i * 3];
      const g = data[i * 3 + 1];
      const b = data[i * 3 + 2];
      const green = Math.min(1, Math.max(0, (g - b - 12) / 36));
      const random = Math.sin(i * 12.9898) * 43758.5453;
      const grain = random - Math.floor(random) - 0.5;
      const path = paths[i] / 255;
      const light = (0.26 + 0.1 * r / 255) * (1 - path) * (1 + 0.42 * grain);
      pixels[i * 4] = 6 + r * light * (1 - 0.45 * green) + path * (94 + 16 * grain);
      pixels[i * 4 + 1] = 10 + g * light + path * (86 + 16 * grain);
      pixels[i * 4 + 2] = 16 + b * light * (1 - 0.2 * green) + path * (77 + 16 * grain);
    }
  }
  await writeTiles(name, x, y, width, height, pixels, { quality: name === "alcatraz" ? 98 : 89 });
}

void park();
