import { foundrySquare } from "./foundrySquare";
import { PLOW_WORKS, SECOND } from "./officeFronts";
import type { Site } from "./catalog";
import { thirdStreet } from "./thirdStreet";
import type { Org, Tier } from "./schema";

export type BrandPalette = {
  /** Calibrated primary anodized glass hex */
  hex: string;
  /** RGB 0-255 tuple for WebGL & CSS */
  rgb: [number, number, number];
  /** Grounded dark base RGB 0-255 */
  baseRgb: [number, number, number];
  /** Specular crown highlight RGB 0-255 */
  crownRgb: [number, number, number];
  /** Luminous vivid selected-state hex (richer brand color, never washed-out peach) */
  selectedHex: string;
  /** Soft street-parcel light bleed hex */
  glowHex: string;
  /** True for monochrome brands rendered as Liquid Titanium Pearl */
  titanium: boolean;
};

const SECTOR_HUES: Record<string, string> = {
  "ai-labs": "#A78BFA",
  "ai-apps": "#818CF8",
  "dev-infra": "#38BDF8",
  enterprise: "#2DD4BF",
  "fintech-crypto": "#FBBF24",
  "health-bio": "#F472B6",
  "robotics-hardware": "#FB923C",
  security: "#60A5FA",
  "consumer-media": "#FB7185",
  "climate-energy": "#4ADE80",
};

const KIND_HUES: Record<string, string> = {
  investor: "#A78BFA",
  accelerator: "#FF6600",
  university: "#38BDF8",
  research: "#2DD4BF",
  community: "#E879F9",
};

const TITANIUM_PALETTE: BrandPalette = {
  hex: "#D8E2EE",
  rgb: [216, 226, 238],
  baseRgb: [110, 126, 146],
  crownRgb: [255, 255, 255],
  selectedHex: "#F1F5F9",
  glowHex: "#CBD5E1",
  titanium: true,
};

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex(rgb: [number, number, number]): string {
  return (
    "#" +
    rgb
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(v: number): number {
  const clamped = Math.max(0, Math.min(1, v));
  const s =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(s * 255);
}

function rgbToOklch([r, g, b]: [number, number, number]): [
  number,
  number,
  number,
] {
  const lr = srgbToLinear(r),
    lg = srgbToLinear(g),
    lb = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  const H = Math.atan2(B, A);
  return [L, C, H];
}

function oklchToRgb([L, C, H]: [number, number, number]): [
  number,
  number,
  number,
] {
  const A = C * Math.cos(H);
  const B = C * Math.sin(H);
  const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
  const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
  const s_ = L - 0.0894841775 * A - 1.291485548 * B;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const lr = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [linearToSrgb(lr), linearToSrgb(lg), linearToSrgb(lb)];
}

function hashHue(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 360) * (Math.PI / 180);
}

/**
 * Calibrate any brand hex into Apple-grade anodized architectural glass:
 * OKLCH L in [0.58, 0.74], C in [0.12, 0.21], with dark grounded base
 * and bright specular crown highlight.
 */
export function calibrateBrandColor(
  rawHex: string | undefined,
  org?: Pick<Org, "id" | "kind" | "sector">,
): BrandPalette {
  const candidate =
    rawHex ||
    (org?.sector && SECTOR_HUES[org.sector]) ||
    (org?.kind && KIND_HUES[org.kind]);

  if (candidate && /^#[0-9a-f]{6}$/i.test(candidate)) {
    const [L, C, H] = rgbToOklch(parseHex(candidate));
    // Low-chroma monochrome colors become Liquid Titanium Pearl
    if (C < 0.032) return TITANIUM_PALETTE;
    const calL = Math.max(0.58, Math.min(0.74, L));
    const calC = Math.max(0.12, Math.min(0.21, C));
    const rgb = oklchToRgb([calL, calC, H]);
    const baseRgb = oklchToRgb([Math.max(0.32, calL * 0.56), calC * 0.82, H]);
    const crownRgb = oklchToRgb([
      Math.min(0.92, calL + 0.2),
      Math.max(0.06, calC * 0.65),
      H,
    ]);
    const selectedRgb = oklchToRgb([
      Math.min(0.78, calL + 0.05),
      Math.min(0.24, calC * 1.18),
      H,
    ]);
    return {
      hex: toHex(rgb),
      rgb,
      baseRgb,
      crownRgb,
      selectedHex: toHex(selectedRgb),
      glowHex: toHex(rgb),
      titanium: false,
    };
  }

  // Deterministic luxury glass hue fallback
  const H = hashHue(org?.id ?? "baymap");
  const rgb = oklchToRgb([0.65, 0.15, H]);
  const baseRgb = oklchToRgb([0.38, 0.12, H]);
  const crownRgb = oklchToRgb([0.86, 0.1, H]);
  const selectedRgb = oklchToRgb([0.72, 0.19, H]);
  return {
    hex: toHex(rgb),
    rgb,
    baseRgb,
    crownRgb,
    selectedHex: toHex(selectedRgb),
    glowHex: toHex(rgb),
    titanium: false,
  };
}

export function orgBrandPalette(org: Pick<Org, "id" | "kind" | "sector" | "brandColor">): BrandPalette {
  return calibrateBrandColor(org.brandColor, org);
}

const TIER_RANK: Record<Tier, number> = { S: 4, A: 3, B: 2, C: 1 };

export function leadTenantOf(site: Site) {
  return tenantsByImportance(site)[0];
}

/** A building's tenants, most important first: rooftop, facade, labels. */
export function tenantsByImportance(site: Site) {
  return [...site.tenants].sort((a, b) => {
    // The data pipeline ranks each building's tenants (0 = rooftop).
    const rk = (a.rank ?? Infinity) - (b.rank ?? Infinity);
    if (rk) return rk;
    const td = TIER_RANK[b.org.tier] - TIER_RANK[a.org.tier];
    if (td) return td;
    const ed = (b.org.editorialRankBoost ?? 0) - (a.org.editorialRankBoost ?? 0);
    if (ed) return ed;
    const rd = (b.org.roles ?? 0) - (a.org.roles ?? 0);
    if (rd) return rd;
    return a.org.id.localeCompare(b.org.id);
  });
}

/**
 * Drawn height of a building: its measured height (Tall Building Inventory,
 * curated override or LiDAR median), so offices stand at true scale beside the
 * real skyline. A small floor keeps one-storey offices visible and clickable.
 */
export function monumentHeight(site: Site): number {
  return Math.max(site.tenants.length ? 8 : 6, site.heightM);
}

export function siteBrandPalette(site: Site): BrandPalette {
  const lead = leadTenantOf(site);
  if (!lead) {
    // Translucent titanium wireframe for pure landmarks
    return {
      hex: "#CBD5E1",
      rgb: [203, 213, 225],
      baseRgb: [100, 116, 139],
      crownRgb: [248, 250, 252],
      selectedHex: "#F1F5F9",
      glowHex: "#94A3B8",
      titanium: true,
    };
  }
  return orgBrandPalette(lead.org);
}

/**
 * Night facade body for a tracked building: dark glass tinted with the brand
 * hue, so offices read as real towers while the lit crown carries the brand.
 */
export function glassBodyHex(pal: BrandPalette): string {
  if (pal.titanium) return "#45474c";
  const [, C, H] = rgbToOklch(pal.rgb);
  return toHex(oklchToRgb([0.4, Math.min(0.075, C * 0.45), H]));
}

/**
 * Glass tinted with the brand hue: enough to tell companies apart, quiet
 * enough to read as architecture rather than paint. The roof cap and the
 * logo carry the full brand colour.
 */
export function facadeGlassRgb(pal: BrandPalette): [number, number, number] {
  if (pal.titanium) return [214, 220, 230];
  const [, C, H] = rgbToOklch(pal.rgb);
  return oklchToRgb([0.7, Math.min(0.05, C * 0.4), H]);
}

/** The same quiet tint as a hex colour, for the extruded far-view shell. */
export function facadeToneHex(pal: BrandPalette): string {
  if (pal.titanium) return "#9aa3b0";
  const [, C, H] = rgbToOklch(pal.rgb);
  return toHex(oklchToRgb([0.58, Math.min(0.045, C * 0.4), H]));
}

/** Thickness of the coloured cap on an office's roof. */
export const ROOF_CAP_M = 1.1;

/** Companies one shared building shows on its roof and facade. */
export const SHARED_MAX = 4;

/** Keep mullions, tenant lighting and architectural trim on the same grid. */
export function facadeGrid(site: Site) {
  const height = Math.max(6, site.displayHeightM ?? monumentHeight(site));
  const floors = site.id === PLOW_WORKS || site.id === SECOND || foundrySquare.has(site.id) || thirdStreet.has(site.id) || site.tenants.some((t) => t.floors.length)
    ? site.floors
    : Math.max(site.floors, Math.round(height / 3.8));
  return { height, floors, storey: height / floors };
}

/**
 * A building's facade colors, top first. The body is its lead company's
 * color; another company's color shows only on the floors it is known to
 * occupy (its address, suite or city registration). Floors nobody is
 * known to hold stay the lead's: a guessed stripe would claim floors the
 * data never gave. Heights in metres; the top segment runs up and the
 * bottom one down without bound.
 */
export function facadeBands(site: Site) {
  const ranked = tenantsByImportance(site);
  if (!ranked.length) return [];
  const { floors, storey } = facadeGrid(site);
  const owner = (f: number) =>
    ranked.find((t) => t.floors.includes(f)) ?? ranked[0];
  const runs: { from: number; to: number; tenant: (typeof ranked)[number] }[] = [];
  for (let f = 1; f <= floors; f++) {
    const t = owner(f);
    const last = runs.at(-1);
    if (last && last.tenant === t) last.to = f;
    else runs.push({ from: f, to: f, tenant: t });
  }
  return runs.reverse().map((r, i, all) => ({
    hi: i === 0 ? Infinity : r.to * storey,
    lo: i === all.length - 1 ? -Infinity : (r.from - 1) * storey,
    pal: orgBrandPalette(r.tenant.org),
  }));
}

/** Roof caps: the one surface where the brand hue is clearly visible. */
export function roofToneHex(pal: BrandPalette): string {
  if (pal.titanium) return "#c8ced8";
  const [, C, H] = rgbToOklch(pal.rgb);
  return toHex(oklchToRgb([0.68, Math.min(0.1, C * 0.65), H]));
}
