import { expect, test } from "vitest";
import { inSF, onlySF, family } from "../scripts/hiring/classify";
import { formatSalary, leverPay } from "../scripts/hiring/boards";
import { snapshot } from "../scripts/hiring/snapshot";
import { Org, Hiring } from "../src/lib/schema";
import { orgs } from "../public/data/sf/orgs.json";
import rows from "../public/data/sf/hiring.json";
import ats from "../data/sf/ats.json";

test.each([
  ["$380K – $500K • Offers Equity", "$380K–$500K"],
  ["$155,000 - $168,750", "$155K–$169K"],
  ["$40 – $55 per hour", "$40–$55 per hour"],
  ["$62.98 – $110.58 / hr", "$62.98–$110.58 per hour"],
  ["$8K – $10K per month", "$8,000–$10,000 per month"],
  ["$40 – $55", "$40–$55"],
  ["$200K • Offers Equity", "$200K • Offers Equity"],
  ["Competitive", undefined],
])("%s reads as %s", (raw, shown) => expect(formatSalary(raw)).toBe(shown));

test("an hourly wage is never rounded to thousands", () => {
  expect(leverPay({ min: 107000, max: 129000, currency: "USD" })).toBe("$107K–$129K");
  expect(leverPay({ min: 34, max: 42.5, currency: "USD", interval: "per-hour-wage" })).toBe("$34–$42.5 per hour");
  expect(leverPay({ min: 34, max: 42 })).toBe("$34–$42 per hour");
  expect(leverPay({ min: 4000, max: 6000, interval: "per-month-salary" })).toBeUndefined();
  expect(leverPay({ min: 34 })).toBeUndefined();
  expect(leverPay()).toBeUndefined();
});

test.each([
  "SF",
  "sf",
  "San Francisco",
  "San Francisco, CA",
  "San Francisco, California, USA",
  "USA / SF",
  "Hybrid - San Francisco",
  "SF | NYC",
  "New York; San Francisco",
  "SF (Hybrid)",
  "San Francisco HQ",
  "CA: San Francisco",
  "SF, CA",
  "San Francisco / London",
  "South SF or SF",
  "South San Francisco, San Francisco",
  "San Francisco - SoMa",
])("%s is in SF", (s) => expect(inSF(s)).toBe(true));
test.each([
  "",
  "SFO",
  "South SF",
  "south san francisco",
  "South San Francisco, CA",
  "S. San Francisco",
  "S SF",
  "SSF",
  "San Francisco Bay Area",
  "SF Bay Area",
  "Greater San Francisco Area",
  "San Francisco Peninsula",
  "SF Metro",
  "Oakland",
  "San Jose",
  "Remote",
  "Remote - USA",
  "San Mateo",
  "NYC, South SF",
  "Bay Area",
  "San Franciscool",
])("%s is outside SF or unspecified", (s) => expect(inSF(s)).toBe(false));
test.each([
  "San Francisco",
  "San Francisco, CA",
  "San Francisco, California, United States",
  "Hybrid - San Francisco",
  "San Francisco Office (Fremont St)",
  "San Francisco (US-SFO-MKT555)",
  "US-SF-HQ",
  "Locations: San Francisco",
  "San Francisco - Onsite",
])("%s is hired in SF alone", (s) => expect(onlySF(s)).toBe(true));
test("an employer's own name is not another place", () =>
  expect(onlySF("Strava SF", "Strava")).toBe(true));
test.each([
  "San Francisco, CA | New York City, NY",
  "Mountain View, CA; San Francisco, CA",
  "San Francisco or Palo Alto",
  "SF | Boston",
  "San Francisco, CA, US; Remote, US",
  "San Francisco - Remote",
  "SF or Remote (US/Canada)",
  "Seattle, San Francisco, New York, Chicago, Atlanta, Remote in the US, Canada",
  "South San Francisco, CA",
  "Remote",
])("%s is open outside SF", (s) => expect(onlySF(s)).toBe(false));
for (const [expected, titles] of Object.entries({
  gtm: [
    "Sales Engineer",
    "Product Marketing Manager",
    "GTM",
    "Head of Partnerships",
    "Account Executive",
    "AI Solutions Engineer",
    "Customer Success",
  ],
  ml: [
    "ML Engineer",
    "Applied Scientist",
    "Research Engineer",
    "MLOps",
    "Machine Learning",
    "LLM Inference",
  ],
  eng: [
    "Engineer",
    "Product Engineer",
    "Software Developer",
    "Staff SRE",
    "QA Lead",
    "Infrastructure Engineer",
    "Backend",
    "Staff+ Software Engineer, Account Abuse (Machine Learning)",
    "Chip Design Verification Engineer",
    "Staff Software Engineer, Growth",
  ],
  product: [
    "Product Lead",
    "Technical Program Manager",
    "Senior Product Manager",
    "PM",
    "Product Owner",
    "Head of Product",
    "AI Product Manager",
  ],
  design: [
    "Designer",
    "Product Designer",
    "UX Writer",
    "Design Lead",
    "UI Designer",
    "Art Director",
    "Product Designer, Growth",
  ],
  ops: [
    "Recruiter",
    "Controller",
    "Chief of Staff",
    "People Operations",
    "General Counsel",
    "Finance Analyst",
    "Recruiter, Applied AI",
    "Product Counsel - HR Products",
    "IT Support Engineer",
    "Policy Design Lead, Health",
  ],
}))
  test.each(titles)("%s → " + expected, (title) =>
    expect(family(title)).toBe(expected),
  );
test("snapshot retains only fresh entries during a board outage", async () => {
  const org = Org.parse(orgs.find((o) => o.id === "anthropic"));
  const now = Date.now();
  const old: Hiring = {
    orgId: org.id,
    status: "hiring",
    sfRoles: 2,
    source: "greenhouse",
    checkedAt: new Date(now).toISOString(),
  };
  const fail = async () => {
    throw Error("timeout");
  };
  const board = { provider: "greenhouse", slug: "anthropic" } as const;
  expect(await snapshot(org, board, fail, now + 86400000, old)).toEqual(old);
  expect(
    (await snapshot(org, board, fail, now + 7 * 86400000, old)).status,
  ).toBe("unknown");
});
test("published hiring data has coverage and consistent family counts", () => {
  const jobs = Hiring.array().parse(rows);
  // Only job boards count (YC's flag names no city), and a failed crawl
  // must not empty the map. The share is of the companies crawled that have a
  // board we know: most small startups have none, and every one added to the
  // map would otherwise look like a board that went quiet.
  const read = jobs.filter((j) => j.status !== "unknown").length;
  const boards = jobs.filter((j) => j.orgId in ats).length;
  expect(read).toBeGreaterThanOrEqual(250);
  expect(read / boards).toBeGreaterThanOrEqual(0.8);
  expect(jobs.some((j) => j.source === "yc")).toBe(false);
  for (const job of jobs) {
    if (job.source === "yc" || job.status === "unknown") continue;
    expect(Object.values(job.families!).reduce((n, v) => n + v, 0)).toBe(
      job.sfRoles,
    );
    expect(job.status === "hiring").toBe(!!job.sfRoles);
  }
});
