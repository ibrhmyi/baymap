import { z } from "zod";
export const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const url = z
  .string()
  .url()
  .regex(/^https?:\/\//);
const text = z.string().trim().min(1);
export const Source = z.object({
  label: text,
  url,
  checkedAt: z.string().date(),
  // The page was quoted in search results, not opened.
  snippet: z.literal(true).optional(),
});
const position = z.tuple([
  z.number().min(-122.56).max(-122.33),
  z.number().min(37.68).max(37.84),
]);
const ring = z
  .array(position)
  .min(4)
  .refine((points) => {
    const first = points[0],
      last = points.at(-1);
    return (
      first &&
      last &&
      first[0] === last[0] &&
      first[1] === last[1] &&
      Math.abs(
        points
          .slice(1)
          .reduce(
            (sum, [x, y], i) =>
              sum +
              (points[i][0] - first[0]) * (y - first[1]) -
              (points[i][1] - first[1]) * (x - first[0]),
            0,
          ),
      ) > 1e-12
    );
  }, "Empty or unclosed footprint");
const polygon = z.array(ring).min(1);
export const geometry = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Polygon"), coordinates: polygon }),
  z.object({
    type: z.literal("MultiPolygon"),
    coordinates: z.array(polygon).min(1),
  }),
]);
export const sectors = [
  "ai-labs",
  "ai-apps",
  "dev-infra",
  "enterprise",
  "fintech-crypto",
  "health-bio",
  "robotics-hardware",
  "security",
  "consumer-media",
  "climate-energy",
] as const;
export const kinds = [
  "company",
  "investor",
  "accelerator",
  "university",
  "research",
  "community",
] as const;
export const legalSuffix =
  /,?\s+(?:incorporated|inc|llc|l\.l\.c|corp|corporation|pbc|ltd)\.?$/i;
export const Org = z
  .object({
    id: slug.refine(
      (id) =>
        !["b", "d", "about", "api", "data", "logos", "brand", "sv"].includes(
          id,
        ),
    ),
    name: text.refine((name) => !legalSuffix.test(name)),
    legalName: text.optional(),
    aliases: z.array(text).optional(),
    formerly: text.optional(),
    kind: z.enum(kinds),
    sector: z.enum(sectors).optional(),
    tags: z.array(text.regex(/^[a-z0-9-]+$/)).max(6),
    oneLiner: text
      .max(95)
      .refine((s) => !s.endsWith(".") && !/^unknown$/i.test(s)),
    domain: text.optional(),
    links: z.object({
      website: url.optional(),
      careers: url.optional(),
      x: url.optional(),
      linkedin: url.optional(),
      github: url.optional(),
    }),
    description: text.max(520).optional(),
    valuation: text.max(48).optional(),
    founders: z.array(text).max(8).optional(),
    investors: z.array(text).max(10).optional(),
    productTags: z.array(text).max(8).optional(),
    editorialRankBoost: z.number().min(0).max(250).optional(),
    approxLocation: text.max(80).optional(),
    founded: z.number().int().optional(),
    stage: z
      .enum([
        "pre-seed",
        "seed",
        "series-a",
        "series-b",
        "series-c-plus",
        "public",
        "acquired",
      ])
      .optional(),
    teamSize: z
      .enum(["1-10", "11-50", "51-200", "201-1000", "1000+"])
      .optional(),
    yc: z.object({ batch: text, slug: text.regex(/^[a-z0-9_-]+$/i) }),
    bigTech: z.boolean().optional(),
    tier: z.enum(["S", "A", "B", "C"]),
    logo: text.optional(),
    brandColor: text.regex(/^#[0-9a-f]{6}$/i).optional(),
    status: z.enum(["active", "acquired", "closed"]),
    sources: z.array(Source).min(1),
  })
  .partial({ yc: true })
  .refine(
    (o) =>
      (o.kind === "company") === !!o.sector &&
      (!o.logo || o.logo === "/logos/" + o.id + ".webp"),
    "Check sector and logo",
  );
export const Building = z.object({
  id: text.regex(/^b-[a-z0-9-]+$/),
  region: z.literal("sf"),
  addresses: z.array(text).min(1),
  name: text.optional(),
  district: slug,
  footprint: geometry,
  footprintInset: geometry,
  heightM: z.number().positive(),
  floors: z.number().int().positive(),
  estimatedFloors: z.boolean(),
  commercial: z.boolean(),
  landmark: z
    .object({
      kind: z.enum(["tower", "historic", "venue", "campus", "civic"]),
      blurb: text,
    })
    .optional(),
  sources: z.object({
    footprint: z.enum(["datasf", "osm"]),
    height: z.enum(["lidar", "osm", "curated"]),
    datasfId: text.optional(),
    osmId: text.optional(),
  }),
  source: Source,
  heightSource: Source,
  landUseSource: Source.optional(),
  /** Year built and construction type on the assessor's roll (scripts/pipeline/facts.ts). */
  built: z.tuple([z.number().int(), z.string()]).optional(),
  /** OSM building parts (podiums, setbacks), heights scaled to the LiDAR roof. */
  massing: z
    .array(
      z.object({
        polygon: z.array(z.array(z.tuple([z.number(), z.number()]))),
        base: z.number().min(0),
        top: z.number().positive(),
      }),
    )
    .optional(),
});
export const Tenancy = z.object({
  orgId: slug,
  buildingId: slug,
  address: text,
  role: z.enum(["hq", "office", "campus", "coworking", "former"]),
  primary: z.boolean(),
  floors: z.array(z.number().int().positive()),
  floorsSource: z
    .enum(["company", "lease", "suite-heuristic", "registration", "research", "building"])
    .optional(),
  /** Occupies every floor; `floors` stays empty. */
  wholeBuilding: z.boolean().optional(),
  /** How many floors, where reports give the count but not which ones. */
  floorCount: z.number().int().positive().optional(),
  suite: text.optional(),
  /** Where the floor comes from, when not the tenancy's own source. */
  floorsEvidence: Source.optional(),
  confidence: z.enum(["verified", "registered", "approximate"]),
  source: Source,
  /** Order within the building: 0 is the rooftop logo, the rest the facades. */
  rank: z.number().int().nonnegative().optional(),
});
const count = z.number().int().nonnegative();
export const RoleItem = z.object({
  title: text,
  url,
  family: z.enum(["eng", "ml", "product", "design", "gtm", "ops"]),
  dept: text.optional(),
  empType: z.enum(["full-time", "internship", "contract"]).optional(),
  workplace: z.enum(["in-person", "hybrid", "remote"]).optional(),
  salary: text.optional(),
  location: text.optional(),
  postedAt: text.optional(),
});
export type RoleItem = z.infer<typeof RoleItem>;
export const Hiring = z.object({
  orgId: slug,
  status: z.enum(["hiring", "no-sf-roles", "unknown"]),
  source: z
    .enum(["greenhouse", "ashby", "lever", "workable", "smartrecruiters", "workday", "yc"])
    .optional(),
  sfRoles: count.optional(),
  remoteRoles: count.optional(),
  totalRoles: count.optional(),
  new7d: count.optional(),
  families: z
    .record(z.enum(["eng", "ml", "product", "design", "gtm", "ops"]), count)
    .optional(),
  jobTypes: z
    .record(z.enum(["full-time", "internship", "contract"]), count)
    .optional(),
  workplaces: z
    .record(z.enum(["in-person", "hybrid", "remote"]), count)
    .optional(),
  top: z
    .array(
      z.object({
        title: text,
        url,
        family: text,
        dept: text.optional(),
        empType: z.enum(["full-time", "internship", "contract"]).optional(),
        workplace: z.enum(["in-person", "hybrid", "remote"]).optional(),
        salary: text.optional(),
        postedAt: text.optional(),
      }),
    )
    .max(500)
    .optional(),
  hasJobFile: z.boolean().optional(),
  boardUrl: url.optional(),
  checkedAt: z.string().datetime(),
});
export type Org = z.infer<typeof Org> & {
  hire?: boolean;
  roles?: number;
  hiring?: Hiring;
};
export type Tenancy = z.infer<typeof Tenancy>;
export type Building = z.infer<typeof Building>;
export type Source = z.infer<typeof Source>;
export type Hiring = z.infer<typeof Hiring>;
export type Kind = Org["kind"];
export type RegionId = Building["region"];
export type Sector = NonNullable<Org["sector"]>;
export type Stage = NonNullable<Org["stage"]>;
export type Tier = Org["tier"];
export function street(address: string) {
  return address
    .toLowerCase()
    .replace(/\b(street|st)\b\.?/g, "st")
    .replace(/\bavenue\b/g, "ave")
    .replace(/\s*(?:#|\b(?:ste|suite|unit|floor|fl)\b).*$/, "")
    .replace(/[^a-z0-9]/g, "");
}
export function validate(
  input: { orgs: unknown; buildings: unknown; tenancies: unknown },
  blocked: string[],
  districtIds: string[],
) {
  const orgs = Org.array().min(1).parse(input.orgs);
  const buildings = Building.array().min(1).parse(input.buildings);
  const tenancies = Tenancy.array().parse(input.tenancies);
  const orgIds = new Set(orgs.map((o) => o.id));
  const byId = new Map(buildings.map((b) => [b.id, b]));
  const pairs = new Set(tenancies.map((t) => t.orgId + "/" + t.buildingId));
  const names = new Set(
    orgs.map((o) => o.name.toLowerCase().replace(/\s+/g, " ")),
  );
  if (
    orgIds.size !== orgs.length ||
    names.size !== orgs.length ||
    byId.size !== buildings.length ||
    pairs.size !== tenancies.length
  )
    throw Error("Duplicate name, ID or tenancy");
  const deny = new Set(blocked.map(street));
  for (const b of buildings) {
    if (!districtIds.includes(b.district))
      throw Error("Invalid district " + b.id);
    if (b.addresses.some((a) => deny.has(street(a))))
      throw Error("Mail drop " + b.id);
  }
  for (const t of tenancies) {
    const b = byId.get(t.buildingId);
    if (!b || !orgIds.has(t.orgId))
      throw Error("Unresolved tenancy " + t.orgId);
    if (!b.addresses.includes(t.address) || deny.has(street(t.address)))
      throw Error("Invalid address " + t.orgId);
    if (t.confidence === "registered" && (!b.commercial || !b.landUseSource))
      throw Error("Commercial parcel required " + t.orgId);
    if (t.floors.some((f) => f > b.floors))
      throw Error("Floor outside building " + t.orgId);
  }
  for (const o of orgs)
    if (tenancies.filter((t) => t.orgId === o.id && t.primary).length !== 1)
      throw Error("Requires exactly one primary tenancy " + o.id);
  return { orgs, buildings, tenancies };
}
