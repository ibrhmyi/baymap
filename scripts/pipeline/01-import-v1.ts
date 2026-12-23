import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";
import {
  legalSuffix,
  street,
  type Sector,
  type Stage,
} from "../../src/lib/schema";
import blocked from "../../data/sf/maildrops.json";

const sectorMap: Record<string, Sector> = {
  AI: "ai-apps",
  Software: "enterprise",
  Infrastructure: "dev-infra",
  "Data & developer tools": "dev-infra",
  Finance: "fintech-crypto",
  Crypto: "fintech-crypto",
  "Health & biotech": "health-bio",
  Consumer: "consumer-media",
  Media: "consumer-media",
  Transportation: "consumer-media",
  Education: "consumer-media",
  Hardware: "robotics-hardware",
  Robotics: "robotics-hardware",
  "Climate & energy": "climate-energy",
  Security: "security",
  Other: "enterprise",
};
export function sector(id: string, original: string) {
  if (
    [
      "openai",
      "anthropic",
      "physical-intelligence",
      "midjourney",
      "elevenlabs",
      "together-ai",
    ].includes(id)
  )
    return "ai-labs";
  return sectorMap[original] ?? original;
}
export function stage(value: string | null): Stage | undefined {
  if (!value) return;
  if (/^series [c-h]$/i.test(value)) return "series-c-plus";
  const stages: Record<string, Stage> = {
    "Pre-seed": "pre-seed",
    Seed: "seed",
    "YC Seed": "seed",
    "Series A": "series-a",
    "Series B": "series-b",
    Acquired: "acquired",
  };
  return stages[value];
}
export function clean(name: string) {
  return name.replace(legalSuffix, "").trim();
}

// Only active physical registrations and documented offices enter review.
// The legacy geocodes, including home and mailbox coordinates, never leave this step.
export function review(path: string) {
  const rows = z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        locationType: z.string(),
        addressLabel: z.string(),
        sector: z.string(),
        stage: z.string(),
      }),
    )
    .parse(JSON.parse(readFileSync(path, "utf8")));
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  for (const x of rows)
    if (x.locationType === "SEC filing")
      counts.set(x.addressLabel, (counts.get(x.addressLabel) || 0) + 1);
  const flags = [...counts]
    .filter(([, count]) => count >= 5)
    .map(([address]) => address);
  const queue = rows.map((x) => {
    const name = clean(x.name),
      key = name.toLowerCase();
    const reason = blocked.some((a) => street(a) === street(x.addressLabel))
      ? "mail-drop"
      : seen.has(key)
        ? "duplicate"
        : flags.includes(x.addressLabel)
          ? "shared-address"
          : x.locationType;
    seen.add(key);
    return {
      id: x.id,
      name,
      reason,
      sector: sector(x.id, x.sector),
      stage: stage(x.stage),
    };
  });
  mkdirSync("review", { recursive: true });
  writeFileSync("review/v1.json", JSON.stringify(queue, null, 2));
  console.log(
    "Input rows",
    rows.length,
    "mail drops",
    queue.filter((x) => x.reason === "mail-drop").length,
    "shared filing addresses",
    flags,
  );
}
if (process.argv[1]?.endsWith("01-import-v1.ts")) review(process.argv[2]);
