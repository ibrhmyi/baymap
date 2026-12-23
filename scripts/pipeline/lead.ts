import type { Org, Tenancy } from "../../src/lib/schema";

const TIER = { S: 4, A: 3, B: 2, C: 1 } as const;
const SIZE: Record<string, number> = {
  "1000+": 5,
  "201-1000": 4,
  "51-200": 3,
  "11-50": 2,
  "1-10": 1,
};

// Open SF roles as a floor on headcount when team size is unknown.
const hiringSize = (roles: number) =>
  roles >= 100 ? 5 : roles >= 30 ? 4 : roles >= 10 ? 3 : roles > 0 ? 2 : 0;

type Ranked = Pick<Org, "id" | "tier" | "stage" | "bigTech" | "teamSize"> & {
  roles?: number;
  editorialRankBoost?: number;
};

/**
 * Order the tenants of each building for its rooftop and facades:
 * rank 0 takes the roof, the rest go around the sides in rank order.
 * Headquarters or a campus it runs first, then tier, then extra floors
 * occupied, then size (public or big tech, team size, open roles).
 */
export function rankTenants<T extends Tenancy>(
  tenancies: T[],
  orgs: Ranked[],
): (T & { rank: number })[] {
  const byId = new Map(orgs.map((o) => [o.id, o]));
  const key = (t: T) => {
    const o = byId.get(t.orgId)!;
    return [
      t.role === "former" ? 0 : 1,
      t.role === "hq" || t.role === "campus" ? 1 : 0,
      TIER[o.tier],
      // One registered floor says the data exists, not that the office is big.
      Math.max(0, t.floors.length - 1),
      o.bigTech || o.stage === "public" ? 1 : 0,
      Math.max(SIZE[o.teamSize ?? ""] ?? 0, hiringSize(o.roles ?? 0)),
      o.editorialRankBoost ?? 0,
      o.roles ?? 0,
    ];
  };
  const groups = new Map<string, T[]>();
  for (const t of tenancies)
    groups.set(t.buildingId, [...(groups.get(t.buildingId) ?? []), t]);
  const rank = new Map<T, number>();
  for (const list of groups.values()) {
    const keyed = list.map((t) => ({ t, k: key(t) }));
    keyed.sort((a, b) => {
      for (let i = 0; i < a.k.length; i++)
        if (a.k[i] !== b.k[i]) return b.k[i] - a.k[i];
      return a.t.orgId.localeCompare(b.t.orgId);
    });
    keyed.forEach(({ t }, i) => rank.set(t, i));
  }
  return tenancies.map((t) => ({ ...t, rank: rank.get(t)! }));
}
