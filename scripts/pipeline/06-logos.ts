import * as icons from "simple-icons";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import records from "../../data/sf/records.json";
import restoredOrgs from "../../data/sf/restored-orgs.json";
import dossiers from "../../data/sf/dossiers.json";
import correctionsFile from "../../data/sf/corrections.json";
import { calibrateBrandColor } from "../../src/lib/colors";
import { curatedColor } from "./brands";

const marks = new Map(
  Object.values(icons)
    .filter((icon) => "slug" in icon)
    .map((icon) => [icon.slug, icon]),
);

const special: Record<string, string> = {
  "y-combinator": "ycombinator",
  "amazon-web-services": "amazonwebservices",
  "internet-archive": "internetarchive",
  "fireworks-ai": "fireworks",
  "scale-ai": "scale",
  "together-ai": "together",
  "new-relic": "newrelic",
  "planet-labs": "planet",
  "hugging-face": "huggingface",
  codeium: "windsurf",
  "weights-and-biases": "weightsandbiases",
  github: "github",
  openai: "openai",
  anthropic: "anthropic",
  cursor: "cursor",
  claude: "claude",
  perplexity: "perplexity",
  vercel: "vercel",
  linear: "linear",
  stripe: "stripe",
  figma: "figma",
  databricks: "databricks",
  cloudflare: "cloudflare",
  supabase: "supabase",
  notion: "notion",
  discord: "discord",
  airbnb: "airbnb",
  uber: "uber",
  doordash: "doordash",
  reddit: "reddit",
  pinterest: "pinterest",
  dropbox: "dropbox",
  coinbase: "coinbase",
  brex: "brex",
  postman: "postman",
  mixpanel: "mixpanel",
  datadog: "datadog",
  mongodb: "mongodb",
  sentry: "sentry",
  twilio: "twilio",
  asana: "asana",
  lyft: "lyft",
  instacart: "instacart",
  salesforce: "salesforce",
  google: "google",
  apple: "apple",
  microsoft: "microsoft",
  adobe: "adobe",
  visa: "visa",
  yelp: "yelp",
  fastly: "fastly",
  hubspot: "hubspot",
  udemy: "udemy",
  eventbrite: "eventbrite",
  unity: "unity",
  webflow: "webflow",
  patreon: "patreon",
  posthog: "posthog",
  langchain: "langchain",
  elevenlabs: "elevenlabs",
  midjourney: "midjourney",
  runway: "runway",
  exa: "exa",
  substack: "substack",
  waymo: "waymo",
  deepgram: "deepgram",
  plaid: "plaid",
  vanta: "vanta",
  block: "square",
};

type Target = {
  id: string;
  name: string;
  domain?: string;
  tier: string;
  brandColor?: string;
  logoUrl?: string;
};

// Ids that an icon set uses for another company of the same name (Helium the mobile network).
const OTHER_BRAND_MARK = new Set(["helium"]);

function vectorSvg(id: string): { svg: string; darkBg: boolean } | undefined {
  if (OTHER_BRAND_MARK.has(id)) return undefined;
  if (id === "y-combinator") {
    return {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" fill="#FF6600"/><text x="64" y="92" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-weight="800" font-size="84" fill="#FFFFFF">Y</text></svg>',
      darkBg: false,
    };
  }
  const key = special[id] ?? id.replaceAll("-", "");
  const lobeFile = "node_modules/@lobehub/icons-static-svg/icons/" + key + ".svg";
  if (existsSync(lobeFile)) {
    const raw = readFileSync(lobeFile, "utf8")
      .replaceAll("1em", "96")
      .replaceAll("currentColor", "#11151E");
    return { svg: raw, darkBg: false };
  }
  const icon = marks.get(key);
  if (icon) {
    const hexNum = parseInt(icon.hex, 16);
    const r = (hexNum >> 16) & 255;
    const g = (hexNum >> 8) & 255;
    const b = hexNum & 255;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const darkBg = lum > 0.72;
    const fill = darkBg ? "#" + icon.hex : lum < 0.08 ? "#11151E" : "#" + icon.hex;
    const svg = icon.svg.replace(
      "<svg",
      `<svg width="96" height="96" fill="${fill}"`,
    );
    return { svg, darkBg };
  }
  return undefined;
}

function monogramSvg(id: string, name: string, rawColor?: string): string {
  const pal = calibrateBrandColor(curatedColor(id) ?? rawColor, {
    id,
    kind: "company",
  });
  const bg1 = pal.titanium ? "#1E2636" : pal.hex;
  const bg2 = pal.titanium
    ? "#0B0E14"
    : `rgb(${Math.round(pal.baseRgb[0] * 0.65)}, ${Math.round(pal.baseRgb[1] * 0.65)}, ${Math.round(pal.baseRgb[2] * 0.65)})`;
  const words = name
    .replace(/[^A-Za-z0-9\s-]/g, "")
    .split(/[\s-]+/)
    .filter(Boolean);
  const initials =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : (words[0]?.slice(0, 2) || "B").toUpperCase();
  const fontSize = initials.length > 1 ? 52 : 68;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="${bg1}"/>
        <stop offset="1" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="128" height="128" fill="url(#g)"/>
    <rect x="0" y="0" width="128" height="58" fill="rgba(255,255,255,0.12)"/>
    <text x="64" y="83" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-weight="800" letter-spacing="-2" font-size="${fontSize}" fill="#FFFFFF">${initials}</text>
  </svg>`;
}

/**
 * Sample dominant non-background chromatic color straight from a rendered logo
 * so every 3D building's anodized glass color matches its actual logo color!
 */
async function extractDominantColor(png: Buffer, id: string): Promise<string> {
  const brand = curatedColor(id);
  if (brand) return brand;

  const { data } = await sharp(png)
    .resize(48, 48)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Detect corner background pixel
  const bgR = data[0],
    bgG = data[1],
    bgB = data[2];

  const bins = Array.from({ length: 24 }, () => ({
    count: 0,
    r: 0,
    g: 0,
    b: 0,
    weight: 0,
  }));
  let chromaticPixels = 0;
  const totalPixels = data.length / 3;

  for (let i = 0; i < data.length; i += 3) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    // Skip pixels matching the canvas backdrop (only if backdrop is neutral white/black)
    const bgSat = (Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB)) / 255;
    if (
      bgSat < 0.12 &&
      Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB) < 28
    ) {
      continue;
    }
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const sat = max === 0 ? 0 : delta / max;
    const val = max / 255;
    if (sat < 0.22 || val < 0.16) continue;

    let hue = 0;
    if (delta > 0) {
      if (max === r) hue = ((g - b) / delta) % 6;
      else if (max === g) hue = (b - r) / delta + 2;
      else hue = (r - g) / delta + 4;
      hue = ((hue * 60) + 360) % 360;
    }
    const idx = Math.floor(hue / 15) % 24;
    const w = sat * (0.4 + 0.6 * val);
    bins[idx].count++;
    bins[idx].weight += w;
    bins[idx].r += r * w;
    bins[idx].g += g * w;
    bins[idx].b += b * w;
    chromaticPixels++;
  }

  // Monochrome logo -> Liquid Titanium Pearl
  if (chromaticPixels / totalPixels < 0.035) return "#FFFFFF";

  bins.sort((a, b) => b.weight - a.weight);
  const top = bins[0];
  if (!top || top.weight <= 0) return "#FFFFFF";
  const r = Math.round(top.r / top.weight);
  const g = Math.round(top.g / top.weight);
  const b = Math.round(top.b / top.weight);
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
      .join("")
  );
}

async function fetchImage(
  url: string,
  minStd: number,
  headers?: Record<string, string>,
): Promise<Buffer | undefined> {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return undefined;
    const buf = Buffer.from(await res.arrayBuffer());
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height || meta.width < 32 || meta.height < 32) return undefined;
    const stats = await sharp(buf).ensureAlpha().stats();
    if (Math.max(...stats.channels.slice(0, 3).map((c) => c.stdev)) < minStd) return undefined;
    return buf;
  } catch {
    return undefined;
  }
}

// The touch icon a site publishes for phones: usually a 180px square mark, far
// sharper than the 16-32px favicons most large companies serve.
async function fetchSiteIcon(domain?: string): Promise<Buffer | undefined> {
  if (!domain || FOREIGN_FAVICON.has(domain)) return undefined;
  const base = "https://" + domain + "/";
  const candidates: { url: string; size: number }[] = [];
  try {
    const res = await fetch(base, {
      signal: AbortSignal.timeout(8000),
      headers: { "user-agent": "Mozilla/5.0 (Macintosh) BayMap logo check" },
    });
    if (res.ok) {
      const page = await res.text();
      const head = page.indexOf("</head>");
      const html = head > 0 ? page.slice(0, head) : page.slice(0, 400_000);
      for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
        const rel = /rel=["']([^"']+)["']/i.exec(tag)?.[1].toLowerCase() ?? "";
        const href = /href=["']([^"']+)["']/i.exec(tag)?.[1];
        if (!href || !/icon/.test(rel) || /mask-icon/.test(rel)) continue;
        const size = Number(/sizes=["'](\d+)x/i.exec(tag)?.[1] ?? (/apple/.test(rel) ? 180 : 0));
        if (size && size < 64) continue;
        candidates.push({ url: new URL(href.replace(/&amp;/g, "&"), res.url).href, size });
      }
    }
  } catch {
    // Fall through to the conventional path.
  }
  candidates.sort((a, b) => b.size - a.size);
  candidates.push({ url: base + "apple-touch-icon.png", size: 180 });
  for (const { url } of candidates.slice(0, 4)) {
    const img = await fetchImage(url, 16);
    if (img && ((await sharp(img).metadata()).width ?? 0) >= 64) return img;
  }
  return undefined;
}

// The logo Wikidata records for the company whose official website is this
// domain. Wikimedia asks automated clients to go slowly, so calls queue.
const WIKI_HEADERS = { "user-agent": "BayMapLogoCheck/1.0 (logo tiles for a map of SF companies)" };
let wikiQueue: Promise<unknown> = Promise.resolve();
type WikiClaim = { mainsnak?: { datavalue?: { value?: unknown } } };
type WikiResult = {
  search?: { id: string }[];
  entities?: Record<string, { claims?: Record<string, WikiClaim[]> }>;
};
function wikiJson(url: string): Promise<WikiResult | undefined> {
  const run = wikiQueue.then(async () => {
    for (const pause of [1500, 30000]) {
      await new Promise((r) => setTimeout(r, pause));
      const res = await fetch(url, { headers: WIKI_HEADERS, signal: AbortSignal.timeout(10000) });
      if (res.status === 429) continue;
      return res.ok ? ((await res.json()) as WikiResult) : undefined;
    }
    return undefined;
  });
  wikiQueue = run.catch(() => undefined);
  return run.catch(() => undefined);
}
async function fetchWikidataLogo(name: string, domain?: string): Promise<Buffer | undefined> {
  // LOGO_NO_WIKI leaves Wikimedia alone, for runs with many new companies or while it limits us.
  if (process.env.LOGO_NO_WIKI) return undefined;
  if (!domain) return undefined;
  const root = domain.replace(/^www\./, "");
  const found = await wikiJson(
    "https://www.wikidata.org/w/api.php?action=wbsearchentities&language=en&limit=5&format=json&search=" +
      encodeURIComponent(name),
  );
  const ids = (found?.search ?? []).map((x) => x.id);
  if (!ids.length) return undefined;
  const got = await wikiJson(
    "https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&ids=" + ids.join("|"),
  );
  for (const id of ids) {
    const claims = got?.entities?.[id]?.claims ?? {};
    const sites = (claims.P856 ?? []).map((c) => String(c.mainsnak?.datavalue?.value ?? ""));
    const ours = sites.some((u) => {
      try {
        const host = new URL(u).hostname.replace(/^www\./, "");
        return host === root || host.endsWith("." + root);
      } catch {
        return false;
      }
    });
    const file = claims.P154?.[0]?.mainsnak?.datavalue?.value as string | undefined;
    if (!ours || !file) continue;
    const img = await fetchImage(
      "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file.replaceAll(" ", "_")) + "?width=320",
      16,
      WIKI_HEADERS,
    );
    if (!img) return undefined;
    // Trim margins, then keep only marks that stay legible on a square tile.
    const trimmed = await sharp(img).trim().png().toBuffer().catch(() => img);
    const meta = await sharp(trimmed).metadata();
    const aspect = (meta.width ?? 1) / (meta.height ?? 1);
    return aspect <= 2.6 && aspect >= 0.4 ? trimmed : undefined;
  }
  return undefined;
}

async function tileFrom(img: Buffer): Promise<Buffer> {
  const { data } = await sharp(img).ensureAlpha().resize(64, 64, { fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
  let lumSum = 0,
    opaque = 0;
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3] > 128) {
      lumSum += (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      opaque++;
    }
  const bg = opaque && lumSum / opaque > 0.78 ? "#11151E" : "#F5F7FA";
  const mark = await sharp(img).resize(96, 96, { fit: "inside" }).png().toBuffer();
  return sharp({ create: { width: 128, height: 128, channels: 4, background: bg } })
    .composite([{ input: mark, gravity: "center" }])
    .flatten({ background: bg })
    .png()
    .toBuffer();
}

// Domains whose favicon is another company's mark or a generic placeholder.
const FOREIGN_FAVICON = new Set(["workstep.com", "watershed.com", "akasa.com", "kpmg.com", "runloop.ai", "zitara.com"]);

async function fetchFavicon(domain?: string): Promise<Buffer | undefined> {
  if (!domain || FOREIGN_FAVICON.has(domain)) return undefined;
  try {
    const res = await fetch(
      `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`,
      { signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) return undefined;
    const buf = Buffer.from(await res.arrayBuffer());
    // Flat marks compress small (Harvey's is under 300 bytes); size checks catch the globe.
    if (buf.length < 150) return undefined;
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height || meta.width < 32 || meta.height < 32)
      return undefined;
    const stats = await sharp(buf).ensureAlpha().stats();
    const maxStd = Math.max(...stats.channels.slice(0, 3).map((c) => c.stdev));
    if (maxStd < 16) return undefined;
    return buf;
  } catch {
    return undefined;
  }
}

// A tile that still matches its letter monogram, so a real mark may now be found.
async function isMonogram(path: string, target: Target): Promise<boolean> {
  const raw = (buf: Buffer) =>
    sharp(buf).resize(32, 32).removeAlpha().raw().toBuffer();
  const [a, b] = await Promise.all([
    raw(readFileSync(path)),
    raw(
      await sharp(Buffer.from(monogramSvg(target.id, target.name, target.brandColor)))
        .png()
        .toBuffer(),
    ),
  ]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - b[i]);
  return diff / a.length < 12;
}

async function renderTile(target: Target): Promise<Buffer> {
  const vec = vectorSvg(target.id);
  if (vec) {
    if (target.id === "y-combinator") {
      return sharp(Buffer.from(vec.svg), { density: 200 })
        .resize(128, 128)
        .png()
        .toBuffer();
    }
    const bg =
      target.id === "anthropic"
        ? "#E4B598"
        : vec.darkBg
          ? "#11151E"
          : "#F5F7FA";
    const mark = await sharp(Buffer.from(vec.svg), { density: 260 })
      .resize(84, 84, { fit: "inside", withoutEnlargement: false })
      .png()
      .toBuffer();
    const composite = await sharp({
      create: { width: 128, height: 128, channels: 4, background: bg },
    })
      .composite([{ input: mark, gravity: "center" }])
      .flatten({ background: bg })
      .png()
      .toBuffer();
    const stats = await sharp(composite).stats();
    const maxStd = Math.max(...stats.channels.slice(0, 3).map((c) => c.stdev));
    if (maxStd >= 18) return composite;
  }

  // The company's own logo as published on its Y Combinator profile.
  const official = target.logoUrl ? await fetchImage(target.logoUrl, 0) : undefined;
  if (official) return tileFrom(official);

  const icon = await fetchSiteIcon(target.domain);
  if (icon) {
    // An opaque touch icon already is a tile: use it edge to edge.
    const { data, info } = await sharp(icon).ensureAlpha().resize(32, 32, { fit: "fill" }).raw().toBuffer({ resolveWithObject: true });
    const alpha = (x: number, y: number) => data[(y * info.width + x) * 4 + 3];
    const opaque = [alpha(1, 1), alpha(30, 1), alpha(1, 30), alpha(30, 30)].every((a) => a > 240);
    return opaque
      ? sharp(icon).resize(128, 128, { fit: "cover" }).flatten({ background: "#F5F7FA" }).png().toBuffer()
      : tileFrom(icon);
  }

  const wiki = await fetchWikidataLogo(target.name, target.domain);
  if (wiki) return tileFrom(wiki);

  const fav = await fetchFavicon(target.domain);
  if (fav) {
    const { data } = await sharp(fav)
      .ensureAlpha()
      .resize(64, 64, { fit: "inside" })
      .raw()
      .toBuffer({ resolveWithObject: true });
    let lumSum = 0,
      opaqueCount = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 128) {
        lumSum +=
          (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        opaqueCount++;
      }
    }
    const avgLum = opaqueCount ? lumSum / opaqueCount : 0.5;
    const bg = avgLum > 0.78 ? "#11151E" : "#F5F7FA";
    const resized = await sharp(fav)
      .resize(88, 88, { fit: "inside" })
      .png()
      .toBuffer();
    const tile = await sharp({
      create: { width: 128, height: 128, channels: 4, background: bg },
    })
      .composite([{ input: resized, gravity: "center" }])
      .flatten({ background: bg })
      .png()
      .toBuffer();
    const stats = await sharp(tile).stats();
    const maxStd = Math.max(...stats.channels.slice(0, 3).map((c) => c.stdev));
    if (maxStd >= 18) return tile;
  }

  return sharp(
    Buffer.from(monogramSvg(target.id, target.name, target.brandColor)),
    { density: 200 },
  )
    .resize(128, 128)
    .png()
    .toBuffer();
}

async function generate() {
  mkdirSync("public/logos", { recursive: true });
  const dossierMap = dossiers as Record<
    string,
    { brandColor?: string; tier?: string }
  >;
  const map = new Map<string, Target>();

  // 1. All 234 core verified orgs
  for (const r of records) {
    map.set(r.id, {
      id: r.id,
      name: r.name,
      domain: r.domain,
      tier: dossierMap[r.id]?.tier ?? "B",
      brandColor: dossierMap[r.id]?.brandColor,
    });
  }

  // 2. Every restored tenant gets a tile: lead tenants crown the roof and the rest are shown
  // on the facades of shared buildings.
  for (const r of restoredOrgs) {
    map.set(r.id, {
      id: r.id,
      name: r.name,
      domain: r.domain,
      tier: r.tier,
      brandColor: r.brandColor,
      logoUrl: r.logoUrl,
    });
  }

  // Renamed or re-domained companies (corrections.json) need their current
  // brand, not the old one's YC logo or monogram.
  const corrections = correctionsFile as Record<string, { name?: string; domain?: string } | string>;
  for (const target of map.values()) {
    const fix = corrections[target.id];
    if (!fix || typeof fix === "string" || (!fix.name && !fix.domain)) continue;
    if (fix.name) target.name = fix.name;
    if (fix.domain && fix.domain !== target.domain) {
      target.domain = fix.domain;
      target.logoUrl = undefined;
    }
    if (fix.name) target.logoUrl = undefined;
  }

  const targets = [...map.values()];
  const logoColors: Record<string, string> = {};
  const regenerated = new Set<string>();
  const previous: Record<string, string> = existsSync("data/sf/logo-colors.json")
    ? JSON.parse(readFileSync("data/sf/logo-colors.json", "utf8"))
    : {};
  let done = 0;

  for (let i = 0; i < targets.length; i += 16) {
    const batch = targets.slice(i, i + 16);
    await Promise.all(
      batch.map(async (target) => {
        const fastPath = "public/logos/" + target.id + "@2x.webp";
        let png: Buffer;
        // A YC logo replaces an older favicon or monogram tile unless a vector mark exists.
        const refresh =
          (process.env.LOGO_REFRESH_IDS ?? "").split(",").includes(target.id) ||
          (!!process.env.LOGO_REFRESH_OFFICIAL && !!target.logoUrl && !vectorSvg(target.id)) ||
          (!!process.env.LOGO_RETRY_MONOGRAMS && existsSync(fastPath) && (await isMonogram(fastPath, target)));
        if (refresh) regenerated.add(target.id);
        if (existsSync(fastPath) && (target.tier !== "S" || process.env.LOGO_KEEP_S) && !refresh) {
          // Reuse already-verified existing logo tile to stay super fast, just extract its color
          png = await sharp(fastPath).png().toBuffer();
        } else {
          png = await renderTile(target);
          for (const size of [64, 128]) {
            await sharp(png)
              .resize(size)
              .webp({ quality: 94 })
              .toFile(
                "public/logos/" +
                  target.id +
                  (size === 128 ? "@2x" : "") +
                  ".webp",
              );
          }
        }
        // Keep a building's color stable unless its logo tile changed.
        logoColors[target.id] =
          (!regenerated.has(target.id) && previous[target.id]) ||
          (await extractDominantColor(png, target.id));
        done++;
      }),
    );
  }

  const sortedColors = Object.fromEntries(
    Object.entries({
      // Tiles kept from earlier runs keep their colors.
      ...Object.fromEntries(
        Object.entries(previous).filter(([id]) => existsSync("public/logos/" + id + ".webp")),
      ),
      ...logoColors,
    }).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(
    "data/sf/logo-colors.json",
    JSON.stringify(sortedColors, null, 2) + "\n",
  );
  console.log(
    "Built & color-matched",
    done,
    "logos across all SF buildings -> data/sf/logo-colors.json",
  );
}

generate().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
