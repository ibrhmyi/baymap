// Adds companies to data/sf/restored-orgs.json from a reviewed list.
//
// Each entry names the company and one piece of address evidence: the id of
// its active location in the city's business registry, or a page that states
// the address. The script refuses an entry whose registration has ended, whose
// address is a home, a mailbox service or a virtual office, or whose parcel is
// not commercial (audit-locations.ts resolve()). It never guesses a floor:
// only the registered address itself can name one.
//
// An id that exists but is not on the map takes the new address. One that is
// on the map is left alone.
//
//   NODE_USE_ENV_PROXY=1 npx tsx scripts/pipeline/add-companies.ts batch.json
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, saveFootprints } from "./audit-locations";
import { street, type Kind, type Sector, type Stage, type Tier } from "../../src/lib/schema";

type Entry = {
  id: string;
  name: string;
  legalName?: string;
  aliases?: string[];
  kind?: Kind;
  sector?: Sector;
  stage?: Stage;
  bigTech?: boolean;
  founded?: number;
  teamSize?: string;
  oneLiner: string;
  domain?: string;
  careers?: string;
  ycSlug?: string;
  ycBatch?: string;
  logoUrl?: string;
  tier?: Tier;
  role?: "hq" | "office" | "campus" | "coworking";
  /** Unique id of an active row in the city's business registry. */
  registration?: string;
  /** The street address, where the registry spells it in a way EAS does not know. */
  address?: string;
  /** "Ste 400" or "Fl 4", when the page below states it. */
  unit?: string;
  /**
   * A page that states the address. It stands in for a registration, or backs
   * one where the city has no commercial record of the building: the page then
   * is what shows a public office there.
   */
  source?: {
    label: string;
    url: string;
    checkedAt?: string;
    /** The page was only seen quoted in search results, not opened. */
    snippet?: boolean;
  };
};
type Row = {
  uniqueid: string;
  full_business_address: string;
  location_end_date?: string;
  dba_end_date?: string;
  administratively_closed?: string;
};

const read = (f: string) => JSON.parse(readFileSync("data/sf/" + f, "utf8"));
const CACHE = process.env.AUDIT_CACHE ?? "data/cache";
mkdirSync(CACHE, { recursive: true });

async function rows<T = Row>(where: string, select: string, dataset = "g8m3-pdis"): Promise<T[]> {
  const url =
    `https://data.sf.gov/resource/${dataset}.json?` + new URLSearchParams({ $where: where, $select: select });
  const file = CACHE + "/" + createHash("sha1").update(url).digest("hex") + ".json";
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
  if (!res.ok) throw Error(res.status + " " + url);
  const body = await res.json();
  writeFileSync(file, JSON.stringify(body));
  return body;
}

const UNIT = /\s*(#|\b(apt|apartment|ste|suite|unit|fl|floor|flr|rm|room|bldg|building|ofc)\b).*$/i;
const base = (full: string) => full.replace(/\s+/g, " ").replace(/,.*$/, "").replace(UNIT, "").trim();
/** "Fl 4", "4th Floor" and "Ste 400" as one comparable key each. */
export const place = (full: string) =>
  street(base(full)) +
  "|" +
  full
    .toUpperCase()
    .slice(base(full).length)
    .replace(/\b(FLOOR|FLR|FL)\b/g, "FL")
    .replace(/\b(SUITE|STE|UNIT|RM|ROOM|OFC)\b|#/g, "")
    .replace(/(\d)(ST|ND|RD|TH)\b/g, "$1")
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^(\d+)FL$/, "FL$1");

async function main() {
  const batch: Entry[] = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const orgs: Record<string, unknown>[] = read("restored-orgs.json");
  const curated: { id: string; name: string }[] = read("records.json");
  const virtual = new Set((read("virtual-offices.json") as string[]).map(place));
  const off = new Set(
    (read("unfloored.json") as { orgId: string; reason: string }[])
      .filter((u) => /^(left|held)/.test(u.reason))
      .map((u) => u.orgId),
  );
  const held: Record<string, string> = read("held.json");
  const names = new Map(
    [...curated, ...(orgs as { id: string; name: string }[])].map((o) => [o.name.toLowerCase(), o.id]),
  );
  const refused: Record<string, string> = {};
  let added = 0;
  for (const e of batch) {
    const no = (why: string) => (refused[e.id] = why);
    const at = orgs.findIndex((o) => o.id === e.id);
    if (curated.some((r) => r.id === e.id) || (at >= 0 && !off.has(e.id))) {
      no("already listed");
      continue;
    }
    const twin = names.get(e.name.toLowerCase());
    if (twin && twin !== e.id) {
      no("same name as " + twin);
      continue;
    }
    let full = [e.address, e.unit].filter(Boolean).join(" ");
    if (e.registration) {
      const [r] = await rows(`uniqueid='${e.registration}'`, "uniqueid,full_business_address,location_end_date,dba_end_date,administratively_closed");
      if (!r || r.location_end_date || r.dba_end_date || r.administratively_closed) {
        no("registration not active");
        continue;
      }
      full = r.full_business_address;
      if (/\b(apt|apartment|pmb)\b/i.test(full)) {
        no("home or mailbox (" + full + ")");
        continue;
      }
      const unit = full.slice(base(full).length).trim();
      if (unit && !/^(bldg|building)\b/i.test(unit) && e.role !== "coworking") {
        const [{ n }] = (await rows(
          `upper(full_business_address)='${full.toUpperCase().replace(/'/g, "''")}' AND location_end_date IS NULL`,
          "count(*) as n",
        )) as unknown as { n: string }[];
        if (Number(n) > 12) {
          no("suite shared by " + n + " businesses (" + full + ")");
          continue;
        }
      }
    } else if (!e.source || !e.address) {
      no("no address evidence");
      continue;
    }
    if (virtual.has(place(full)) || virtual.has(street(base(e.address ?? full)) + "|")) {
      no("virtual office or mail service (" + full + ")");
      continue;
    }
    const { registration, source, address: _a, unit: _u, ...org } = e;
    void _a;
    void _u;
    const f = await resolve(e.address ?? base(full), !!source);
    if (typeof f === "string") {
      no(f + " (" + full + ")");
      continue;
    }
    // The current land use record gives some small residential buildings commercial area that the
    // 2023 one does not. Where that one has homes only, a page has to show the office.
    if (!source && f.eas?.parcel) {
      const [was] = await rows<{ landuse?: string; totalcomm?: string }>(
        `mapblklot='${f.eas.parcel}'`,
        "landuse,totalcomm",
        "fdfd-xptc",
      );
      if (was?.landuse === "RESIDENT" && !Number(was.totalcomm)) {
        no("homes only in the 2023 land use record (" + full + ")");
        continue;
      }
    }
    const row = {
      ...(at >= 0 ? orgs[at] : {}),
      ...org,
      kind: e.kind ?? "company",
      tier: e.tier ?? "C",
      buildingId: "b-" + f.address.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      address: f.address,
      role: e.role ?? "office",
      confidence: source ? (source.snippet ? "approximate" : "verified") : "registered",
      sourceLabel: (source && source.label + (source.snippet ? " (seen in search results)" : "")) ?? "DataSF · Registered Business Locations",
      sourceUrl:
        source?.url ?? "https://data.sf.gov/resource/g8m3-pdis.json?uniqueid=" + encodeURIComponent(registration!),
      registryFull: full,
      ...(source?.checkedAt ? { checkedAt: source.checkedAt } : {}),
    };
    if (at >= 0) orgs[at] = row;
    else orgs.push(row);
    names.set(e.name.toLowerCase(), e.id);
    for (const key of Object.keys(held)) if (key.startsWith(e.id + "@")) delete held[key];
    added++;
  }
  writeFileSync("data/sf/restored-orgs.json", JSON.stringify(orgs, null, 2) + "\n");
  writeFileSync("data/sf/held.json", JSON.stringify(held, null, 1) + "\n");
  saveFootprints();
  for (const [id, why] of Object.entries(refused)) console.log("refused", id, "·", why);
  console.log("added", added, "of", batch.length);
}
if (process.argv[1]?.endsWith("add-companies.ts")) void main();
