import MiniSearch, { type SearchOptions } from "minisearch";
import { officeAddress, tenancyAt, type Catalog, type Selection } from "./catalog";
import { LANDMARK_PINS, type LandmarkPin } from "./landmarkPins";
import type { Org, Hiring } from "./schema";
import { category } from "./view";

export type Entry = {
  id: string;
  group: string;
  name: string;
  other?: string;
  detail: string;
  logo?: string;
  org?: Org;
  selection?: Selection;
  landmark?: LandmarkPin;
};

const OFF_MAP = "Not on the map";

const TIER_BOOST = { S: 2.2, A: 1.7, B: 1.25, C: 1 } as const;

// "open ai", "OpenAI" and "open-ai" all name the same company.
function squash(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** The query with each pair of neighbouring letters swapped back, in turn. */
function swaps(query: string) {
  return Array.from({ length: Math.max(0, query.length - 1) }, (_, i) =>
    query.slice(0, i) + query[i + 1] + query[i] + query.slice(i + 2),
  ).filter((s, i) => s !== query && !/\s/.test(query.slice(i, i + 2)));
}

export function indexCatalog(data: Catalog, postings?: Map<string, Hiring>) {
  const entries: Entry[] = [];
  for (const o of data.orgs) {
    const firstOffice = data.offices.get(o.id)?.[0];
    const tenant = firstOffice && tenancyAt(firstOffice, o.id);
    entries.push({
      id: "org:" + o.id,
      group: "Organizations",
      name: o.name,
      other: [
        squash(o.name),
        o.domain,
        ...(o.aliases ?? []),
        ...(o.productTags ?? []),
        o.oneLiner,
        o.yc?.batch,
        category(o),
      ]
        .filter(Boolean)
        .join(" "),
      detail: category(o) + (tenant ? " · " + officeAddress(tenant) : ""),
      logo: o.logo,
      org: o,
      selection: { kind: "org", id: o.id },
    });
  }
  for (const o of data.orgs) {
    const job = postings?.get(o.id);
    if (!job) continue;
    for (const role of (job.top ?? []).slice(0, 8))
      entries.push({
        id: "role:" + o.id + ":" + role.url,
        group: "Open Roles",
        name: role.title,
        other: o.name + " " + (role.dept ?? ""),
        detail: o.name + (role.salary ? " · " + role.salary : ""),
        logo: o.logo,
        org: o,
        selection: { kind: "org", id: o.id },
      });
  }
  for (const b of data.sites)
    entries.push({
      id: b.id,
      group: "Buildings",
      name: b.name || b.addresses[0],
      other: b.addresses.join(" "),
      detail:
        (b.name ? b.addresses[0] + " · " : "") +
        b.tenants.length +
        (b.tenants.length === 1 ? " organization" : " organizations"),
      selection: { kind: "building", id: b.id },
    });
  // Known organizations without a checked SF office answer a search instead of
  // leaving it empty.
  for (const name of data.offmap)
    entries.push({
      id: "offmap:" + name,
      group: OFF_MAP,
      name,
      detail: "No current SF office on record",
    });
  for (const { properties: d } of data.districts.features)
    entries.push({
      id: "district:" + d.id,
      group: "Neighborhoods",
      name: d.name,
      detail: "San Francisco",
      selection: { kind: "district", id: d.id },
    });
  for (const landmark of LANDMARK_PINS)
    entries.push({
      id: landmark.id,
      group: "Landmarks",
      name: landmark.name,
      other: squash(landmark.name) + " " + landmark.district,
      detail: landmark.district,
      landmark,
    });
  const index = new MiniSearch<Entry>({
    fields: ["name", "other"],
    storeFields: [
      "group",
      "name",
      "detail",
      "logo",
      "org",
      "selection",
      "landmark",
    ],
    searchOptions: {
      boost: { name: 6 },
      prefix: true,
      fuzzy: 0.16,
      combineWith: "AND",
    },
  });
  index.addAll(entries);
  return (query: string) => {
    const q = query.trim();
    const sq = squash(q);
    const options = {
      // A name the query spells out (ignoring spaces) beats a stronger token
      // match, so "open ai" finds OpenAI before Open Philanthropy; better-known
      // organizations edge out obscure ones with similar names.
      boostDocument: (
        _id: unknown,
        _term: string,
        stored?: Record<string, unknown>,
      ) => {
        const name = squash(String(stored?.name ?? ""));
        const tier = (stored?.org as Org | undefined)?.tier;
        return (
          (!sq ? 1 : name === sq ? 30 : name.startsWith(sq) ? 6 : 1) *
          (tier ? TIER_BOOST[tier] : 1)
        );
      },
    };
    const run = (text: typeof MiniSearch.wildcard | string, more?: SearchOptions) =>
      index.search(text, { ...options, ...more }) as unknown as (Entry & { score: number })[];
    const found = run(q || MiniSearch.wildcard);
    // "door dash" has two tokens but DoorDash has one; try it squashed too.
    if (/\s/.test(q)) found.push(...run(sq));
    // Nothing: "strpie" is two edits from Stripe, one more than fuzzy forgives.
    if (!found.length)
      for (const text of swaps(q)) found.push(...run(text, { fuzzy: false }));
    // Still nothing: "openai jobs" asks for OpenAI, whatever the other word is.
    if (!found.length && /\s/.test(q)) found.push(...run(q, { combineWith: "OR" }));
    const seen = new Set<string>();
    // Before anything is typed: who hires most among the best known, a role each.
    const roles = (m: Entry) => (q ? 0 : (m.org?.roles ?? 0));
    const key = (m: Entry) => (q || !m.id.startsWith("role:") ? m.id : "role:" + m.org!.id);
    const matches = found
      .sort((a, b) => b.score - a.score || roles(b) - roles(a))
      .filter((m) => !seen.has(key(m)) && seen.add(key(m)))
      .filter((m) => q || m.group !== OFF_MAP);
    const groups = new Map<string, Entry[]>();
    for (const result of matches) {
      const group = groups.get(result.group) ?? [];
      if (group.length < 5) group.push(result);
      groups.set(result.group, group);
    }
    return Array.from(groups.entries())
      .sort(([a], [b]) => Number(a === OFF_MAP) - Number(b === OFF_MAP))
      .flatMap(([, group]) => group);
  };
}
