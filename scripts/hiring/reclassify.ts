// Re-applies the role classifier to the published snapshot without crawling job boards:
// updates each role's family in public/data/sf/jobs/*.json and the family counts in
// hiring.json. Run after changing classify.ts: npx tsx scripts/hiring/reclassify.ts
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { family } from "./classify";

const dir = "public/data/sf/";
type Role = { title: string; family: string };
const hiring: {
  orgId: string;
  families?: Record<string, number>;
  top?: Role[];
}[] = JSON.parse(readFileSync(dir + "hiring.json", "utf8"));
let changed = 0;
for (const row of hiring) {
  for (const r of row.top ?? []) r.family = family(r.title);
  const file = dir + "jobs/" + row.orgId + ".json";
  if (!existsSync(file) || !row.families) continue;
  const jobs: { roles: Role[] } = JSON.parse(readFileSync(file, "utf8"));
  const families: Record<string, number> = {};
  for (const r of jobs.roles) {
    const next = family(r.title);
    if (next !== r.family) changed++;
    r.family = next;
    families[next] = (families[next] ?? 0) + 1;
  }
  row.families = families;
  writeFileSync(file, JSON.stringify(jobs));
}
writeFileSync(dir + "hiring.json", JSON.stringify(hiring));
console.log("Reclassified", changed, "roles");
