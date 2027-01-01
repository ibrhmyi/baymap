// Moves restored organizations from estimated buildings onto real DataSF buildings.
//
// For each organization in data/sf/restored-orgs.json the script finds a current
// address: an active DataSF registered business location whose name matches, or
// else the address the organization already had. It then looks up the address
// point (EAS), the building footprint with its LiDAR height, and the parcel's land use.
// An organization stays on the map only at a commercial building that is not
// a known mail drop. The rest leave the map and are listed in offmap.json, so
// search can still say they are not on the map.
//
// Run with network access to data.sf.gov:
//   NODE_USE_ENV_PROXY=1 npx tsx scripts/pipeline/audit-locations.ts
// Responses are cached under $AUDIT_CACHE (default data/cache), which is not committed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { street } from "../../src/lib/schema";

const CACHE = process.env.AUDIT_CACHE ?? "data/cache";
mkdirSync(CACHE, { recursive: true });
const today = "2026-12-18";

type Org = {
  id: string;
  name: string;
  legalName?: string;
  aliases?: string[];
  founded?: number;
  ycBatch?: string;
  buildingId: string;
  address: string;
  role: string;
  confidence: string;
  approxLocation?: string;
  sourceLabel: string;
  sourceUrl: string;
  [k: string]: unknown;
};
type RB = { id: string; address: string; hub?: boolean; [k: string]: unknown };
type Footprint = {
  address: string;
  aliases?: string[];
  eas: { lng: number; lat: number; parcel: string | null; id: string } | null;
  override: null;
  landmark: string | null;
  geometry: { type: string; coordinates: unknown };
  sourceType: "lidar" | "osm" | "tower";
  sourceId: string;
  heightM: number;
  floors: number | null;
  landUse?: { residentialUnits: number; commercialArea: number };
  commercialWay?: true;
  matchedBy?: "parcel";
  /** What shows offices in a building the city keeps no address for. */
  officeUse?: { label: string; url: string; checkedAt?: string; snippet?: true };
};
/**
 * A building the city's outlines do not have, so a table names it: those on piers, which have no
 * address point either, and those put up since the outlines were drawn in 2010 (The Canyon at
 * Mission Rock, 1011 3rd St). `offices` is what shows that companies have offices in it.
 */
type Pier = {
  address: string;
  aliases?: string[];
  /** OpenStreetMap way that draws the building. */
  way: string;
  offices: NonNullable<Footprint["officeUse"]>;
};

const orgs: Org[] = JSON.parse(readFileSync("data/sf/restored-orgs.json", "utf8"));
const rbs: RB[] = JSON.parse(readFileSync("data/sf/restored-buildings.json", "utf8"));
const fps: Footprint[] = JSON.parse(readFileSync("data/sf/footprints.json", "utf8"));
const overrides: Record<string, unknown> = JSON.parse(
  readFileSync("data/sf/buildings.overrides.json", "utf8"),
);
const piers: Pier[] = JSON.parse(readFileSync("data/sf/piers.json", "utf8"));
const maildrops: string[] = JSON.parse(readFileSync("data/sf/maildrops.json", "utf8"));
const offmap: string[] = JSON.parse(readFileSync("data/sf/offmap.json", "utf8"));
const hubIds = new Set(rbs.filter((b) => b.hub).map((b) => b.id));
const dropStreets = new Set(maildrops.map(street));

async function get<T>(url: string): Promise<T> {
  const file = CACHE + "/" + createHash("sha1").update(url).digest("hex") + ".json";
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
      if (!res.ok) throw Error(res.status + " " + url);
      const body = await res.json();
      writeFileSync(file, JSON.stringify(body));
      return body as T;
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt));
    }
  }
}
const soql = (dataset: string, params: Record<string, string>) =>
  "https://data.sf.gov/resource/" + dataset + ".json?" + new URLSearchParams(params);

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>) {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

// Names compare without punctuation or legal suffixes.
const suffix =
  /\b(INCORPORATED|INC|LLC|L L C|CORPORATION|CORP|CO|PBC|LTD|LIMITED|LP|PC|A DELAWARE CORPORATION|DBA)\b/g;
const norm = (s: string) =>
  s
    .toUpperCase()
    .replace(/&/g, " AND ")
    .replace(/[^A-Z0-9 ]+/g, " ")
    .replace(suffix, " ")
    .replace(/\s+/g, " ")
    .trim();
const firstYear = (o: Org) => {
  const m = o.ycBatch?.match(/(\d{2})\s*$/);
  const yc = m ? 2000 + Number(m[1]) : undefined;
  return Math.min(o.founded ?? 9999, yc ?? 9999);
};

type Registration = {
  uniqueid: string;
  ttxid: string;
  ownership_name: string;
  dba_name: string;
  full_business_address: string;
  city?: string;
  location_start_date?: string;
  location_end_date?: string;
  dba_end_date?: string;
  administratively_closed?: string;
  certificate_number?: string;
  naic_code?: string;
  self_reported_naics_code?: string;
};

// Food, retail, personal services, construction and property businesses share names
// with startups often enough that a candidate never matches one of them.
const offSector = (r: Registration) =>
  /^(72|44|45|812|23|531)/.test(r.self_reported_naics_code ?? r.naic_code ?? "");
// Venture-backed startups are corporations; an LLC or sole owner with the same name is
// almost always another business.
const corporate = (r: Registration, names: string[]) =>
  /\b(inc|incorporated|corp|corporation|pbc|co|company|technologies|labs)\b\.?\s*$/i.test(
    r.ownership_name.replace(/\s+dba\s+.*$/i, "").trim(),
  ) ||
  // An owner registered under exactly the startup's own distinctive name.
  (names.some((n) => n.length >= 6 && n === norm(r.ownership_name) && n === norm(r.dba_name)));
// A suite shared by many active businesses is a virtual office or mailbox service.
async function crowded(full: string) {
  const rows = await get<{ n: string }[]>(
    soql("g8m3-pdis", {
      $select: "count(*) as n",
      $where: `upper(full_business_address) = '${full.toUpperCase().replace(/'/g, "''")}' AND location_end_date IS NULL`,
    }),
  );
  return Number(rows[0]?.n ?? 0) > 12;
}

async function registrations(o: Org) {
  // A business with several active locations is placed at the one picked by hand
  // (its main office rather than a clinic, store or depot).
  if (o.registryPick)
    return get<Registration[]>(
      soql("g8m3-pdis", {
        $where: `uniqueid = '${String(o.registryPick).replace(/'/g, "''")}' AND location_end_date IS NULL`,
      }),
    );
  // Candidates with generic names match only on their known legal names.
  const own = (o.registryNames as string[] | undefined) ?? [o.name, o.legalName, ...(o.aliases ?? [])];
  const names = [...new Set(own.filter(Boolean) as string[])]
    .map(norm)
    .filter((n) => n.length >= 3);
  const rows: Registration[] = [];
  for (const n of names) {
    const q = n.replace(/'/g, "''");
    const res = await get<Registration[]>(
      soql("g8m3-pdis", {
        $where:
          `(starts_with(upper(ownership_name), '${q}') OR starts_with(upper(dba_name), '${q}'))` +
          ` AND location_end_date IS NULL AND dba_end_date IS NULL AND upper(city) = 'SAN FRANCISCO'`,
        $limit: "400",
      }),
    );
    rows.push(...res.filter((r) => names.includes(norm(r.ownership_name)) || names.includes(norm(r.dba_name))));
  }
  return rows;
}

// Street address without suite, apartment or floor.
function baseAddress(full: string) {
  const a = full
    .replace(/\s+/g, " ")
    .replace(/,.*$/, "")
    .replace(/\s*(#|\b(apt|apartment|ste|suite|unit|fl|floor|flr|rm|room|bldg|building|pier\s+\d+\s+ste)\b).*$/i, "")
    .trim();
  return a;
}
const isHome = (full: string) => /\b(apt|apartment)\b/i.test(full);
const title = (s: string) =>
  s
    .toLowerCase()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .replace(/\b0*(\d+)(st|nd|rd|th)\b/gi, (_, n, t) => n + t.toLowerCase());

type Eas = { address: string; longitude: string; latitude: string; parcel_number?: string; eas_baseid: string };
type Fp = { sf16_bldgid: string; mblr?: string; hgt_median_m: string; shape: { type: string; coordinates: number[][][][] } };
type LandUse = { resunits: string; total_comm: string };

// Embarcadero Center has no EAS address and the city geocodes its registrations about a mile
// south, so its towers resolve through their street addresses in the Tall Building Inventory.
const EMBARCADERO_CENTER: Record<string, string> = {
  "1": "301 Clay St",
  "2": "201 Clay St",
  "3": "101 Clay St",
  "4": "150 Drumm St",
};
const resolved = new Map<string, Footprint | string>();
/** Ground area of a shape's first part, in square metres. */
function area(fp: Fp) {
  const ring = fp.shape.coordinates[0][0];
  const [x0, y0] = ring[0];
  let sum = 0;
  for (let i = 1; i < ring.length; i++)
    sum += (ring[i - 1][0] - x0) * (ring[i][1] - y0) - (ring[i - 1][1] - y0) * (ring[i][0] - x0);
  return (Math.abs(sum) / 2) * 88000 * 111195;
}

/** The city's shapes hold a few holes and parts with no area, which the build cannot use. */
function withoutSlivers(shape: Fp["shape"]): Fp["shape"] {
  const solid = (ring: number[][]) => new Set(ring.map((c) => c.map((v) => v.toFixed(6)).join())).size > 2;
  const parts = shape.coordinates.map((part) => part.filter(solid)).filter((part) => part.length);
  return { ...shape, coordinates: parts };
}

/** A building of that table: its outline and height come from OpenStreetMap, never from a guess. */
async function pierBuilding(pier: Pier): Promise<Footprint | string> {
  type Node = { type: "node"; id: number; lon: number; lat: number };
  type Way = { type: "way"; nodes: number[]; tags?: Record<string, string> };
  const { elements } = await get<{ elements: (Node | Way)[] }>(
    `https://api.openstreetmap.org/api/0.6/way/${pier.way}/full.json`,
  );
  const way = elements.find((e): e is Way => e.type === "way");
  if (!way?.tags?.building) return "not a building in OpenStreetMap";
  const at = new Map(elements.flatMap((e) => (e.type === "node" ? [[e.id, [e.lon, e.lat]] as const] : [])));
  const fix = overrides[pier.address] as { heightM: number } | undefined;
  const heightM = fix?.heightM ?? parseFloat(way.tags.height ?? "");
  if (!(heightM > 2)) return "no building height";
  const entry: Footprint = {
    address: pier.address,
    ...(pier.aliases ? { aliases: pier.aliases } : {}),
    eas: null,
    override: null,
    landmark: null,
    geometry: { type: "Polygon", coordinates: [way.nodes.map((n) => at.get(n)!)] },
    sourceType: "osm",
    sourceId: pier.way,
    heightM,
    floors: null,
    officeUse: pier.offices,
  };
  fps.push(entry);
  return entry;
}

export async function resolve(address: string, mixedOk = false): Promise<Footprint | string> {
  const tower = address.match(/^(\d) Embarcadero (Ctr|Center)$/i);
  if (tower && EMBARCADERO_CENTER[tower[1]]) return resolve(EMBARCADERO_CENTER[tower[1]], mixedOk);
  const key = street(address) + (mixedOk ? "|mixed" : "");
  if (resolved.has(key)) return resolved.get(key)!;
  const done = (v: Footprint | string) => (resolved.set(key, v), v);
  if (dropStreets.has(street(address))) return done("mail drop");
  const known = fps.find((f) => [f.address, ...(f.aliases ?? [])].some((a) => street(a) === street(address)));
  if (known) return done(known);
  const pier = piers.find((p) => [p.address, ...(p.aliases ?? [])].some((a) => street(a) === street(address)));
  if (pier) return done(await pierBuilding(pier));
  const upper = address
    .toUpperCase()
    .replace(/\bSTREET\b/, "ST")
    .replace(/\bAVENUE\b/, "AVE")
    .replace(/\bBOULEVARD\b/, "BLVD")
    .replace(/\./g, "");
  // The city spells numbered streets with two digits ("95 03RD ST") and abbreviates suffixes.
  const padded = upper
    .replace(/\b(\d)(ST|ND|RD|TH)\b/g, "0$1$2")
    .replace(/\bCENTER$/, "CTR")
    .replace(/\bPLAZA$/, "PLZ")
    .replace(/\bTERRACE$/, "TER")
    .replace(/\bLANE$/, "LN")
    .replace(/\bALLEY$/, "ALY")
    .replace(/\bPLACE$/, "PL")
    .replace(/\bBROADWAY ST$/, "BROADWAY")
    .replace(/^(\d+) W /, "$1 WEST ");
  let eas: Eas | undefined;
  for (const a of [...new Set([upper, padded])]) {
    eas ??= (await get<Eas[]>(soql("3mea-di5p", { address: a, $limit: "5" })))[0];
  }
  const parts = padded.match(/^(\d+)[A-Z]?\s+(.+)$/);
  if (!eas && parts)
    eas = (
      await get<Eas[]>(
        soql("3mea-di5p", {
          $where: `address_number='${parts[1]}' AND starts_with(street_full_street_name, '${parts[2].replace(/'/g, "")}')`,
          $limit: "5",
        }),
      )
    )[0];
  // Some large buildings have no EAS base address;
  // the city's geocoded point for another business registered there stands in.
  if (!eas) {
    const reg = (
      await get<{ uniqueid: string; location?: { coordinates: [number, number] } }[]>(
        soql("g8m3-pdis", {
          $where: `upper(full_business_address) = '${padded.replace(/^(\d+) 0(\d)/, "$1 $2").replace(/'/g, "")}' AND location IS NOT NULL`,
          $limit: "1",
        }),
      )
    )[0];
    if (reg?.location)
      eas = {
        address: upper,
        longitude: String(reg.location.coordinates[0]),
        latitude: String(reg.location.coordinates[1]),
        eas_baseid: "registration:" + reg.uniqueid,
      };
  }
  if (!eas) return done("no city address point");
  const lng = Number(eas.longitude),
    lat = Number(eas.latitude);
  const parcel = eas.parcel_number ?? null;
  let land = parcel
    ? (await get<LandUse[]>(soql("c5ge-t6pj", { mapblklot: parcel })))[0]
    : undefined;
  // Condominium lots carry their own numbers; the land use record sits on the parent parcel.
  land ??= (
    await get<LandUse[]>(
      soql("c5ge-t6pj", { $where: `intersects(the_geom, 'POINT (${lng} ${lat})')`, $limit: "1" }),
    )
  )[0];
  if (!land && !mixedOk) return done("no land use record");
  const residentialUnits = Math.round(Number(land?.resunits) || 0),
    commercialArea = Math.round(Number(land?.total_comm) || 0);
  // Mixed-use towers count as offices when most of the floor area is commercial.
  // Data cannot tell a ground-floor office from a home in a residential building, so only a
  // registration checked by hand (mixedUse) is placed there, and only as approximate.
  if (!mixedOk && residentialUnits > 0 && commercialArea < residentialUnits * 1000)
    return done("residential parcel");
  if (!mixedOk && commercialArea <= 0) return done("no commercial floor area");
  let fp = (
    await get<Fp[]>(
      soql("ynuv-fyni", { $where: `intersects(shape, 'POINT (${lng} ${lat})')`, $limit: "3" }),
    )
  )[0];
  if (!fp)
    fp = (
      await get<Fp[]>(
        soql("ynuv-fyni", { $where: `within_circle(shape, ${lat}, ${lng}, 20)`, $limit: "3" }),
      )
    )[0];
  let byParcel = false;
  if (!fp && parcel) {
    fp = (await get<Fp[]>(soql("ynuv-fyni", { mblr: "SF" + parcel, $limit: "3" })))[0];
    byParcel = !!fp;
  }
  if (!fp) return done("no building footprint");
  // A building can be drawn in pieces; a stray one too small to be an office gives way to the main one.
  if (area(fp) < 40 && fp.mblr) {
    const pieces = await get<Fp[]>(soql("ynuv-fyni", { mblr: fp.mblr, $limit: "20" }));
    fp = pieces.reduce((a, b) => (area(b) > area(a) ? b : a), fp);
  }
  const heightM = Number(Number(fp.hgt_median_m).toFixed(2));
  if (!(heightM > 2)) return done("no building height");
  const shared = fps.find((f) => f.sourceType === "lidar" && f.sourceId === fp.sf16_bldgid);
  if (shared) {
    const alias = title(eas.address);
    const taken = fps.some((f) => [f.address, ...(f.aliases ?? [])].some((a) => street(a) === street(alias)));
    if (!taken) (shared.aliases ??= []).push(alias);
    return done(shared);
  }
  if (heightM > 60 && !overrides[title(eas.address)]) {
    // LiDAR medians understate towers, so tall buildings take the city's Tall Building Inventory height.
    const tall = (
      await get<{ objectid: string; height_ft?: string }[]>(
        soql("5kya-mfst", {
          $where: `intersects(polygon, 'POINT (${lng} ${lat})')` + (parcel ? ` OR mapblocklot = '${parcel}'` : ""),
          $limit: "1",
        }),
      )
    )[0];
    // Mid-rise towers missing from the inventory keep their measured LiDAR median height.
    overrides[title(eas.address)] = tall?.height_ft
      ? { heightM: Number((Number(tall.height_ft) * 0.3048).toFixed(1)), floors: null, objectId: tall.objectid }
      : {
          heightM,
          floors: null,
          source: {
            label: "DataSF · Building Footprints LiDAR median height (not in the Tall Building Inventory)",
            url: `https://data.sf.gov/resource/ynuv-fyni.json?sf16_bldgid=${fp.sf16_bldgid}`,
            checkedAt: today,
          },
        };
  }
  const entry: Footprint = {
    address: title(eas.address),
    eas: { lng, lat, parcel, id: eas.eas_baseid },
    override: null,
    landmark: null,
    geometry: withoutSlivers(fp.shape),
    sourceType: "lidar",
    sourceId: fp.sf16_bldgid,
    heightM,
    floors: null,
    ...(land ? { landUse: { residentialUnits, commercialArea } } : {}),
    ...(byParcel ? { matchedBy: "parcel" as const } : {}),
  };
  // Two organizations in one building can resolve it at the same time.
  const twin = fps.find((f) => f.address === entry.address);
  if (twin) return done(twin);
  fps.push(entry);
  return done(entry);
}

const regUrl = (r: Registration) =>
  "https://data.sf.gov/resource/g8m3-pdis.json?uniqueid=" + encodeURIComponent(r.uniqueid);
const buildingId = (f: Footprint) => "b-" + f.address.toLowerCase().replace(/[^a-z0-9]+/g, "-");

async function main() {
  const report: string[] = [];
  const kept: Org[] = [];
  const removed: { org: Org; why: string }[] = [];
  const hubbed = orgs.filter((o) => hubIds.has(o.buildingId)).length;

  const results = await pool(orgs, 8, async (o) => {
    // A candidate is a notable organization proposed for the map; it stays only if the
    // city registry places it at a commercial building.
    const candidate = o.sourceLabel === "Candidate";
    const fromHub = hubIds.has(o.buildingId) || candidate;
    const fromFiling = /SEC Form D/.test(o.sourceLabel);
    const fakeAddress = /\bHub$/.test(o.address);
    // Curated flagship entries keep their address unless it is invented.
    const tryRegistry = fromHub || fromFiling || fakeAddress || o.sourceLabel.startsWith("DataSF");
    const year = firstYear(o);
    let regs: Registration[] = [];
    if (tryRegistry) {
      const raw = await registrations(o);
      if (candidate && process.env.AUDIT_DEBUG) console.error("RAW", o.id, raw.length, raw.map((r) => r.ownership_name + "|" + r.full_business_address + "|" + (r.location_start_date ?? "").slice(0, 4)).join(" ; ").slice(0, 300));
      regs = raw.filter(
        (r) =>
          !isHome(r.full_business_address) &&
          (!r.location_start_date || year === 9999 || Number(r.location_start_date.slice(0, 4)) >= year - 1),
      );
      if (candidate) {
        const own = [o.name, ...((o.registryNames as string[] | undefined) ?? [])].map(norm);
        regs = regs.filter((r) => corporate(r, own) && !offSector(r));
        const kept: Registration[] = [];
        for (const r of regs) if (!(await crowded(r.full_business_address))) kept.push(r);
        regs = kept;
      }
      // One business behind the name, or the match is not trusted. Candidates are
      // matched by the city's business account, which covers all of its locations.
      const owners = new Set(
        regs.map((r) => (candidate ? r.certificate_number ?? r.uniqueid.split("-").pop() : r.ttxid.split("-")[0])),
      );
      if (owners.size > 1 && !o.registryPick) regs = [];
      regs.sort((a, b) => (b.location_start_date ?? "").localeCompare(a.location_start_date ?? ""));
    }
    let regWhy = "";
    for (const r of regs) {
      // A hand-picked registration whose address the city spelled unusually names it here.
      const at =
        (o.registryPick ? (o.registryAddress as string | undefined) : undefined) ||
        baseAddress(r.full_business_address);
      const f = await resolve(at, !!o.registryPick && !!o.mixedUse);
      if (typeof f === "string") regWhy ||= f + " (" + baseAddress(r.full_business_address) + ")";
      if (typeof f !== "string")
        return {
          o,
          f,
          tenancy: {
            role: o.role === "coworking" ? "office" : o.role,
            confidence: "registered",
            sourceLabel: "DataSF · Registered Business Locations",
            sourceUrl: regUrl(r),
            registryFull: r.full_business_address,
          },
        };
    }
    if (candidate) {
      if (process.env.AUDIT_DEBUG) console.error("CAND", o.id, regs.length ? regWhy : "no-match");
      return { o, skip: true };
    }
    if (fromHub || fakeAddress) return { o, why: regs.length ? "registered at a home or unmapped building" : "no address on record" };
    if (o.registryPick) return { o, why: regWhy || "registration not found" };
    const f = await resolve(o.address);
    // Curated entries that fail a check stay where they are and are listed for manual review.
    if (typeof f === "string" && !tryRegistry) return { o, review: f };
    if (typeof f === "string") return { o, why: f + " (" + o.address + ")" };
    return { o, f, tenancy: {} };
  });

  const review: string[] = [];
  for (const r of results) {
    if ("review" in r) {
      review.push(r.o.id + " · " + r.o.address + " · " + r.review);
      kept.push(r.o);
      continue;
    }
    if ("skip" in r) continue;
    if ("why" in r) {
      removed.push({ org: r.o, why: r.why! });
      continue;
    }
    const o = { ...r.o, ...r.tenancy } as Org;
    o.buildingId = buildingId(r.f!);
    o.address = r.f!.address;
    delete o.approxLocation;
    delete o.registryNames;
    delete o.registryPick;
    delete o.registryAddress;
    delete o.mixedUse;
    kept.push(o);
  }

  // Five or more filing-only tenants and no other evidence at one building point to a
  // registered-agent or mail service address, not to offices.
  const filingOnly = (o: Org) => /SEC Form D/.test(o.sourceLabel);
  const byBuilding = new Map<string, Org[]>();
  for (const o of kept) byBuilding.set(o.buildingId, [...(byBuilding.get(o.buildingId) ?? []), o]);
  for (const [, group] of byBuilding) {
    const filed = group.filter(filingOnly);
    if (filed.length >= 5 && filed.length / group.length >= 0.8)
      for (const o of filed) {
        kept.splice(kept.indexOf(o), 1);
        removed.push({ org: o, why: "shared filing address (" + o.address + ")" });
      }
  }

  // Keep only estimated buildings still in use (none should be hubs).
  const used = new Set(kept.map((o) => o.buildingId));
  const realIds = new Set(fps.map(buildingId));
  const keptBuildings = rbs.filter((b) => used.has(b.id) && !realIds.has(b.id) && !b.hub);

  const names = new Set(offmap);
  for (const { org } of removed) names.add(org.name);
  for (const o of kept) names.delete(o.name);
  writeFileSync("data/sf/restored-orgs.json", JSON.stringify(kept, null, 2) + "\n");
  writeFileSync("data/sf/restored-buildings.json", JSON.stringify(keptBuildings, null, 2) + "\n");
  writeFileSync("data/sf/footprints.json", JSON.stringify(fps, null, 2) + "\n");
  writeFileSync("data/sf/buildings.overrides.json", JSON.stringify(overrides));
  writeFileSync("data/sf/offmap.json", JSON.stringify([...names].sort((a, b) => a.localeCompare(b)), null, 0) + "\n");

  const why = removed.reduce<Record<string, number>>((m, r) => {
    const k = r.why.replace(/ \(.*\)$/, "");
    m[k] = (m[k] ?? 0) + 1;
    return m;
  }, {});
  report.push(
    `Checked ${orgs.length} restored organizations on ${today}; ${hubbed} were on invented neighborhood hubs.`,
    `Kept ${kept.length} on real buildings (${kept.filter((o) => o.sourceLabel.startsWith("DataSF")).length} via DataSF registrations).`,
    `Moved ${removed.length} off the map: ${JSON.stringify(why)}`,
    `Estimated buildings left: ${keptBuildings.length}`,
    `Curated entries to review by hand:\n  ${review.join("\n  ")}`,
  );
  writeFileSync(
    CACHE + "/audit-removed.json",
    JSON.stringify(removed.map((r) => ({ id: r.org.id, name: r.org.name, why: r.why })), null, 1),
  );
  console.log(report.join("\n"));
}
// Importing this module (add-building.ts) reuses resolve() without running the audit.
if (process.argv[1]?.endsWith("audit-locations.ts")) main();

export function saveFootprints() {
  writeFileSync("data/sf/footprints.json", JSON.stringify(fps, null, 2) + "\n");
  writeFileSync("data/sf/buildings.overrides.json", JSON.stringify(overrides));
}
