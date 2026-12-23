import type { Site } from "./catalog";
import type { Org, Hiring } from "./schema";

export type Lens = {
  visible?: Set<string>;
  /** The top-bar category; "All" keeps city-scale labels to tech organizations. */
  mode?: string;
  query?: boolean;
  hiring?: boolean;
  jobs?: Map<string, Hiring>;
};

const TIER_BASE = { S: 1000, A: 650, B: 350, C: 120 } as const;
const STAGE_WEIGHT: Record<string, number> = {
  public: 90,
  "series-c-plus": 70,
  "series-b": 50,
  "series-a": 35,
  seed: 20,
  "pre-seed": 12,
  acquired: 25,
};

/**
 * Continuous progressive zoom LOD pin budget (11.5 -> 18.5):
 * Top iconic anchors remain visible at city skyline zoom (never 0!),
 * progressively revealing unicorns, Series A/B, and every seed startup as you zoom in.
 */
// Few labels at city scale so the leaders read first; more appear as you zoom in.
export function budget(zoom: number, small: boolean) {
  // Fewer, so the city between them stays visible; the list holds the rest.
  if (zoom < 13.1) return small ? 5 : 10;
  if (zoom < 14.5) return small ? 7 : 14;
  if (zoom < 15.8) return small ? 9 : 18;
  return small ? 12 : 26;
}

/**
 * Uncapped logarithmic Ecosystem Prominence Score:
 * Eliminates the old cap-at-60 tie bug so 576 roles > 522 > 120 > 15 > 0.
 */
export function orgPriority(org: Org, job?: Hiring, match = false) {
  const roles = job?.sfRoles ?? org.roles ?? 0;
  const isHiring = job ? job.status === "hiring" : !!org.hire;
  return (
    TIER_BASE[org.tier] +
    (org.editorialRankBoost ?? 0) +
    Math.round(Math.log1p(roles) * 38) +
    (isHiring && !roles ? 24 : 0) +
    (org.stage ? (STAGE_WEIGHT[org.stage] ?? 0) : 0) +
    (match ? 500 : 0)
  );
}

export function rank(
  site: Site,
  lens: Lens,
  selected = false,
  hovered = false,
) {
  const matches = site.tenants.filter(
    (t) => !lens.visible || lens.visible.has(t.orgId),
  );
  const scored = matches.map(({ org }) => {
    const job = lens.jobs?.get(org.id) ?? org.hiring;
    return {
      org,
      roles: job?.sfRoles ?? org.roles ?? 0,
      score: orgPriority(org, job, lens.query),
      hiring: job ? job.status === "hiring" : !!org.hire,
    };
  });
  const lead = scored.sort(
    (a, b) =>
      (lens.hiring ? b.roles - a.roles : 0) ||
      b.score - a.score ||
      a.org.id.localeCompare(b.org.id),
  )[0];
  return {
    site,
    org: lead?.org,
    // Every tenant the lens shows, best first: the label falls back down this
    // list when the lead is already pinned on another building.
    orgs: scored.map((t) => t.org),
    hire: scored.some((t) => t.hiring),
    roles: scored.reduce((n, t) => n + t.roles, 0),
    score:
      Math.max(0, ...scored.map((t) => t.score)) +
      4 * Math.log2(Math.max(1, site.tenants.length)) +
      (selected ? 100000 : 0) +
      (hovered ? 50000 : 0),
  };
}
