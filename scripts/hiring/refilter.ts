// Re-applies the San Francisco-only rule to the published snapshot without
// crawling job boards: drops stored roles whose location names another city
// or remote work, recounts each company in hiring.json, removes job files left
// empty, and drops YC's city-less "is hiring" flag. Each stored role keeps one
// location string, so a posting that listed other cities as separate places
// is only caught by the next crawl. Run after changing onlySF in classify.ts:
// npx tsx scripts/hiring/refilter.ts && npm run data:report
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { Hiring, type RoleItem } from "../../src/lib/schema";
import { orgs } from "../../public/data/sf/orgs.json";
import { onlySF } from "./classify";

const dir = "public/data/sf/";
const week = 7 * 86400000;
const names = new Map(orgs.map((o) => [o.id, o.name]));
const rows = Hiring.array().parse(
  JSON.parse(readFileSync(dir + "hiring.json", "utf8")),
);
let dropped = 0;
const next = rows.map((row): Hiring => {
  if (row.source === "yc")
    return { orgId: row.orgId, status: "unknown", checkedAt: row.checkedAt };
  const file = dir + "jobs/" + row.orgId + ".json";
  if (row.status !== "hiring" || !existsSync(file)) return row;
  const jobs: { roles: RoleItem[] } = JSON.parse(readFileSync(file, "utf8"));
  const roles = jobs.roles.filter((r) =>
    onlySF(r.location ?? "San Francisco", names.get(row.orgId)),
  );
  dropped += jobs.roles.length - roles.length;
  const count = <K extends string>(key: (r: RoleItem) => K | undefined) => {
    const out: Partial<Record<K, number>> = {};
    for (const r of roles) {
      const k = key(r);
      if (k) out[k] = (out[k] ?? 0) + 1;
    }
    return out;
  };
  const now = Date.parse(row.checkedAt);
  const recent = roles.filter(
    (r) =>
      r.postedAt &&
      Date.parse(r.postedAt) > now - week &&
      Date.parse(r.postedAt) <= now,
  ).length;
  if (roles.length) writeFileSync(file, JSON.stringify({ ...jobs, roles }));
  else rmSync(file);
  return {
    ...row,
    status: roles.length ? "hiring" : "no-sf-roles",
    sfRoles: roles.length,
    families: count((r) => r.family as keyof NonNullable<Hiring["families"]>),
    jobTypes: count((r) => r.empType),
    workplaces: count((r) => r.workplace),
    new7d: recent || undefined,
    top: roles.slice(0, 6).map((r) => ({
      title: r.title,
      url: r.url,
      family: r.family,
      dept: r.dept,
      empType: r.empType,
      workplace: r.workplace,
      salary: r.salary,
      postedAt: r.postedAt,
    })),
    hasJobFile: roles.length > 0,
  };
});
writeFileSync(dir + "hiring.json", JSON.stringify(Hiring.array().parse(next)));
console.log(
  "Dropped",
  dropped,
  "roles open outside San Francisco;",
  next.filter((r) => r.status === "hiring").length,
  "companies hiring in SF",
);
