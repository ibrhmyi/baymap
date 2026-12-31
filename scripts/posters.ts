import { writeFileSync } from "node:fs";
import { chromium, type Browser } from "@playwright/test";
import sharp from "sharp";
import { LANDMARK_PINS } from "../src/lib/landmarkPins";

/**
 * Render the stills that stand in for the live map: the loading posters that
 * sit under it while its tiles load (src/styles/skyline*.webp), and the
 * landmark covers in the gallery and under each landmark as it loads
 * (public/landmarks/*.webp). Run after changing how the city looks, against a
 * running server:
 *
 *   npx tsx scripts/posters.ts http://localhost:3000
 *
 * Name some to render only those: `... http://localhost:3000 skyline coit-tower`.
 * Set CHROMIUM_PATH to use a browser other than Playwright's own.
 */
type Poster = {
  name: string;
  file: string;
  path: string;
  viewport: { width: number; height: number };
  width: number;
  /** The part to keep: its centre and size, as shares of the viewport. */
  crop?: [x: number, y: number, size: number];
};
// A landmark's page leaves room for its caption; a cover is only the subject.
const covers: Record<string, Poster["crop"]> = {
  "555-california": [0.5, 0.44, 0.74],
  alcatraz: [0.5, 0.48, 0.95],
  "asian-art": [0.49, 0.48, 0.55],
  "bay-bridge": [0.5, 0.42, 0.84],
  "cal-academy": [0.51, 0.47, 0.68],
  "chase-center": [0.47, 0.46, 0.72],
  "city-hall": [0.5, 0.52, 0.6],
  "coit-tower": [0.5, 0.46, 0.68],
  "de-young": [0.5, 0.53, 0.68],
  exploratorium: [0.47, 0.49, 0.75],
  "ferry-building": [0.51, 0.54, 0.66],
  "golden-gate": [0.56, 0.52, 0.86],
  "oracle-park": [0.48, 0.47, 0.66],
  "painted-ladies": [0.49, 0.46, 0.64],
  "palace-fine-arts": [0.5, 0.48, 0.62],
  "salesforce-tower": [0.5, 0.42, 0.76],
  sfmoma: [0.51, 0.52, 0.66],
  "sutro-tower": [0.5, 0.44, 0.72],
  transamerica: [0.5, 0.43, 0.72],
  "transit-center": [0.5, 0.42, 0.76],
};
const cover: Poster["crop"] = [0.5, 0.43, 0.72];
const posters: Poster[] = [
  // Each viewport is also the background size in spatial.css.
  { name: "skyline", file: "src/styles/skyline.webp", path: "/", viewport: { width: 1440, height: 900 }, width: 1080 },
  { name: "skyline-phone", file: "src/styles/skyline-phone.webp", path: "/", viewport: { width: 390, height: 844 }, width: 480 },
  ...LANDMARK_PINS.map(({ id }) => {
    const name = id.slice(3);
    return {
      name,
      file: `public/landmarks/${name}.webp`,
      path: `/?landmark=${name}`,
      viewport: { width: 720, height: 480 },
      width: 720,
      crop: covers[name] ?? cover,
    };
  }),
];

async function render(browser: Browser, url: string, poster: Poster) {
  const { viewport, width, crop: [x, y, size] = [0.5, 0.5, 1] } = poster;
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: Math.max(1, width / (viewport.width * size)),
    // No flights: the first idle frame is the finished view.
    reducedMotion: "reduce",
  });
  await page.addInitScript(() =>
    addEventListener("baymap:ready", (e) => {
      const map = (e as CustomEvent).detail;
      map.once("idle", () => (document.documentElement.dataset.idle = "1"));
    }),
  );
  await page.goto(url + poster.path, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("html[data-idle]", { state: "attached", timeout: 180000 });
  // The city alone: the page draws its own panels, pins and vignette.
  await page.addStyleTag({
    content:
      "body *:not(:has(#city)):not(#city):not(#city *), .maplibregl-control-container { visibility: hidden !important }" +
      "#city::after, main::before, main::after { display: none !important } #city { opacity: 1 !important }",
  });
  const png = await page.screenshot({
    timeout: 120000,
    clip: {
      x: (x - size / 2) * viewport.width,
      y: (y - size / 2) * viewport.height,
      width: size * viewport.width,
      height: size * viewport.height,
    },
  });
  await page.close();
  const webp = await sharp(png).resize(width, Math.round((width * viewport.height) / viewport.width)).webp({ quality: 72, effort: 6 }).toBuffer();
  writeFileSync(poster.file, webp);
  console.log(poster.name, webp.length, "bytes");
}

async function main(url = "http://localhost:3000", ...names: string[]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const queue = posters.filter((p) => !names.length || names.includes(p.name));
  // Software rendering takes every core it is given; three at once is enough.
  await Promise.all(
    [0, 1, 2].map(async () => {
      for (let next = queue.shift(); next; next = queue.shift())
        await render(browser, url, next);
    }),
  );
  await browser.close();
}
void main(...process.argv.slice(2));
