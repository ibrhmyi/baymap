// Adds real DataSF buildings to data/sf/footprints.json by street address, so a curated
// tenancy (records.json) can point at them. Uses the same checks as audit-locations.ts:
// EAS address point, commercial land use, footprint and LiDAR or Tall Building height.
//
//   npx tsx scripts/pipeline/add-building.ts "345 Spear St" "300 Howard St"
import { resolve, saveFootprints } from "./audit-locations";

async function main() {
  const addresses = process.argv.slice(2);
  if (!addresses.length) throw Error("Pass one or more street addresses");
  for (const a of addresses) {
    const f = await resolve(a, process.env.MIXED === "1");
    console.log(a, "→", typeof f === "string" ? "SKIPPED: " + f : f.address + " (" + f.heightM + " m, " + f.sourceType + " " + f.sourceId + ")");
  }
  saveFootprints();
}
main();
