/**
 * Floors from the city's business registry. Most companies' addresses on
 * the map carry no suite or floor, but their active DataSF registration
 * often does ("595 Pacific Ave Fl 5", "100 Pine St Ste 1250"). For every
 * building with a tenancy whose own address names no floor, fetch the
 * active registrations at its street addresses, match them to the
 * companies we place there by name, and keep every floor they name.
 *
 * A company that is the only active registration at its building's
 * addresses occupies the whole building.
 *
 * Writes data/sf/registry-floors.json; scripts/pipeline/floors.ts reads it.
 * Run: npx tsx scripts/pipeline/registry-floors.ts
 */
import { writeFileSync } from "node:fs";
import { compile } from "./04-validate";

const API = "https://data.sf.gov/resource/g8m3-pdis.json";
type Row = {
  uniqueid: string;
  dba_name?: string;
  ownership_name?: string;
  full_business_address?: string;
};
export type RegistryFloor =
  | { floors: number[]; suite: boolean; full: string; registration: string; name: string }
  | { whole: true; registration: string; name: string };

const LEGAL =
  /\b(INC|LLC|LLP|LP|CORP|CORPORATION|CO|LTD|PBC|THE|HQ|SF|USA|US|TECHNOLOGIES|TECHNOLOGY|LABS?|AI|HOLDINGS|GROUP|COMPANY|AND|OF|SAN|FRANCISCO|OFFICE)\b/g;
/** Upper-case words of a name, without legal suffixes or punctuation. */
const words = (name: string) =>
  name
    .toUpperCase()
    .replace(/&/g, " AND ")
    .replace(/[^A-Z0-9 ]/g, " ")
    .replace(LEGAL, " ")
    .split(/\s+/)
    .filter(Boolean);

/**
 * A registration is the org's when its business or owner name holds every
 * word of the org's name, an alias, its legal name, or its domain. A
 * subsidiary or vendor under another name ("Guckenheimer @Twitch") is not
 * the company's own floor.
 */
function names(row: Row, keys: string[][]) {
  return [row.dba_name ?? "", row.ownership_name ?? ""].some((name) => {
    if (name.includes("@")) return false;
    const have = words(name);
    const joined = have.join("");
    return keys.some(
      (key) =>
        key.every((w) => have.includes(w)) ||
        (key.join("").length >= 5 &&
          (joined === key.join("") || joined.startsWith(key.join("")))),
    );
  });
}

const SUFFIX =
  /^(ST|STREET|AVE|AVENUE|BLVD|WAY|PL|PLZ|PLAZA|DR|XING|ALY|LN|CT|TER|BLDG|SQ|CIR|HWY|RD)$/;
/** "1 Market Plz Ste 2400" → "1 MARKET", to compare registrations by building. */
export function street(address: string) {
  const [, num, rest] = address.toUpperCase().replace(/\./g, "").match(/^(\d+)\s+(.*)$/) ?? [];
  if (!num) return address.toUpperCase();
  const name = rest
    .split(/\b(?:STE|SUITE|FL|FLR|FLOOR|UNIT|APT|RM|ROOM|OFC|LBBY|ADM|BLDG)\b|#/)[0]
    .split(/\s+/)
    .filter((w) => w && !SUFFIX.test(w) && !/^\d+$/.test(w));
  return num + " " + name.slice(0, 2).join(" ");
}

/** What follows the street: "201 3rd St Ste 6000" → "STE 6000". */
function unit(address: string) {
  const a = address.toUpperCase().replace(/\./g, "").trim();
  return (
    a.match(
      /^\d+\s+(?:[A-Z0-9]+\s+){0,4}?(?:ST|STREET|AVE|AVENUE|BLVD|WAY|PL|PLZ|DR|XING|ALY|LN|CT|BLDG|TER)\b(.*)$/,
    )?.[1] ?? ""
  ).trim();
}

/**
 * Floors an address names, and whether only a suite number implies them.
 * "Fl 11/12" and "31 To 35" are ranges; "Fl 700" and "Ste 1500" are
 * suites, hundreds per floor; "Ste 13-0" and "Ofc 5-15" lead with the floor.
 */
export function floorsIn(address: string): { floors: number[]; suite: boolean } {
  const t = unit(address);
  const range = t.match(/\b(?:FL|FLR|FLOOR)?\s*(\d+)\s*(?:ST|ND|RD|TH)?\s*(?:\/|TO|&)\s*(\d+)\b/);
  if (range && /\b(?:FL|FLR|FLOOR|TO)\b|\//.test(t)) {
    const [a, b] = [Number(range[1]), Number(range[2])];
    const floors = b > a && b - a <= 6 ? [...Array(b - a + 1)].map((_, i) => a + i) : [a, b];
    return { floors, suite: false };
  }
  const floor = t.match(
    /\b(\d+)\s*(?:ST|ND|RD|TH)?\s+(?:FL|FLR|FLOOR)\b|\b(?:FL|FLR|FLOOR)\s+(\d+)(?:ST|ND|RD|TH)?\b/,
  );
  if (floor) {
    const n = Number(floor[1] ?? floor[2]);
    // "Fl 700" is suite 700 on the seventh floor.
    return n >= 100 ? { floors: [Math.floor(n / 100)], suite: true } : { floors: [n], suite: false };
  }
  const suite = t.match(
    /(?:\b(?:STE|SUITE|UNIT|APT|RM|ROOM|OFC)\s*|#\s*|^)[A-Z]?(\d{1,5})(?:-(\d+))?[A-Z]?\b/,
  );
  if (!suite) return { floors: [], suite: true };
  const digits = suite[1];
  if (suite[2] !== undefined && digits.length <= 2) {
    const [a, b] = [Number(digits), Number(suite[2])];
    // "Unit 1-4" spans floors; "13-0" and "5-15" name one.
    return {
      floors: b > a && b <= 9 ? [...Array(b - a + 1)].map((_, i) => a + i) : [a],
      suite: true,
    };
  }
  return {
    floors: [digits.length >= 3 ? Number(digits.slice(0, -2)) : Number(digits)],
    suite: true,
  };
}

async function fetchAt(address: string): Promise<Row[]> {
  const [num, ...rest] = address.toUpperCase().split(/\s+/);
  const first = rest[0]?.replace(/[^A-Z0-9]/g, "");
  if (!num || !first) return [];
  const url = new URL(API);
  url.searchParams.set(
    "$where",
    `upper(full_business_address) like '${num} ${first}%' AND location_end_date IS NULL AND city='San Francisco'`,
  );
  url.searchParams.set("$select", "uniqueid,dba_name,ownership_name,full_business_address");
  url.searchParams.set("$limit", "5000");
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": "baymap-data-pipeline" } });
    if (res.ok) return (await res.json()) as Row[];
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  throw Error("DataSF failed for " + address);
}

async function main() {
  const c = compile();
  const orgs = new Map(c.orgs.map((o) => [o.id, o]));
  const byId = new Map(c.buildings.map((b) => [b.id, b]));
  const missing = c.tenancies.filter((t) => !t.floors.length && t.role !== "former");
  const buildings = [...new Set(missing.map((t) => t.buildingId))];
  const found: Record<string, RegistryFloor> = {};
  let done = 0;
  for (const id of buildings) {
    const b = byId.get(id)!;
    const rows = (await Promise.all(b.addresses.slice(0, 6).map(fetchAt))).flat();
    const here = new Set(b.addresses.map(street));
    for (const t of missing.filter((m) => m.buildingId === id)) {
      const o = orgs.get(t.orgId)!;
      const keys = [o.name, o.id.replace(/-/g, " "), ...(o.aliases ?? []), o.legalName ?? "", o.domain?.split(".")[0] ?? ""]
        .map(words)
        .filter((k) => k.length);
      const own = rows.filter((r) => names(r, keys));
      if (!own.length) continue;
      const first = own[0];
      const name = first.dba_name ?? first.ownership_name ?? "";
      const named = own
        .map((r) => ({ r, ...floorsIn(r.full_business_address ?? "") }))
        .filter((x) => x.floors.length && x.floors.every((f) => f >= 1 && f <= b.floors));
      if (named.length) {
        const floors = [...new Set(named.flatMap((x) => x.floors))].sort((x, y) => x - y);
        found[t.orgId + "@" + t.buildingId] = {
          floors,
          suite: named.every((x) => x.suite),
          full: named[0].r.full_business_address!,
          registration: named[0].r.uniqueid,
          name,
        };
        continue;
      }
      const mine = new Set(own.map((r) => r.uniqueid));
      const others = rows.filter(
        (r) => here.has(street(r.full_business_address ?? "")) && !mine.has(r.uniqueid),
      );
      if (!others.length)
        found[t.orgId + "@" + t.buildingId] = { whole: true, registration: first.uniqueid, name };
    }
    if (++done % 25 === 0)
      console.log(done, "/", buildings.length, "buildings;", Object.keys(found).length, "resolved");
  }
  writeFileSync(
    "data/sf/registry-floors.json",
    JSON.stringify(
      Object.fromEntries(Object.entries(found).sort(([a], [b]) => a.localeCompare(b))),
      null,
      1,
    ) + "\n",
  );
  console.log("floors found for", Object.keys(found).length, "of", missing.length, "tenancies");
}
if (process.argv[1]?.endsWith("registry-floors.ts")) void main();
