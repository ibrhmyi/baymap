import { readFileSync, writeFileSync } from "node:fs";
import { Board, feed, matchesEmployer } from "./boards";
import { client, pool } from "./network";
import { orgs } from "../../public/data/sf/orgs.json";
import type { Org } from "../../src/lib/schema";

// Finds job boards for companies that data/sf/ats.json does not cover yet.
// A board counts when the company's own site links to it, or when a
// Greenhouse board names the company as its employer. Only adds entries.

const PATTERNS: [Board["provider"], RegExp][] = [
  ["greenhouse", /(?:job-boards|boards)(?:\.eu)?\.greenhouse\.io\/(?:embed\/job_board(?:\/js)?\?for=)?([\w.-]+)/gi],
  ["greenhouse", /greenhouse\.io\/embed\/job_board(?:\/js)?\?for=([\w.-]+)/gi],
  ["ashby", /jobs\.ashbyhq\.com\/([\w.%-]+)/gi],
  ["lever", /jobs\.lever\.co\/([\w.-]+)/gi],
  ["workable", /apply\.workable\.com\/([\w.-]+)/gi],
  ["smartrecruiters", /(?:careers|jobs)\.smartrecruiters\.com\/([\w.-]+)/gi],
];
const NOT_SLUGS = new Set(["embed", "api", "v1", "js", "jobs", "j", "oauth", "static", "assets", "favicon.ico"]);
const PATHS = ["", "/careers", "/jobs", "/company/careers", "/about/careers", "/careers/", "/join", "/join-us", "/about"];

async function page(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(9000),
      headers: { "user-agent": "Mozilla/5.0 (Macintosh) BayMap job board finder" },
      redirect: "follow",
    });
    if (!response.ok) {
      await response.body?.cancel();
      return "";
    }
    return (await response.text()).slice(0, 2_000_000);
  } catch {
    return "";
  }
}

function linked(html: string): Board[] {
  const found = new Map<string, Board>();
  for (const [provider, pattern] of PATTERNS) {
    for (const match of html.matchAll(pattern)) {
      const slug = decodeURIComponent(match[1]).replace(/\.$/, "");
      if (NOT_SLUGS.has(slug.toLowerCase()) || !/^[\w.-]+$/.test(slug)) continue;
      found.set(provider + ":" + slug.toLowerCase(), { provider, slug });
    }
  }
  for (const match of html.matchAll(/([a-z0-9-]+)\.(wd\d+)\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([A-Za-z0-9_-]+)/g)) {
    if (["wday", "en-US"].includes(match[3])) continue;
    const slug = match[1] + "." + match[2] + "." + match[3];
    found.set("workday:" + slug.toLowerCase(), { provider: "workday", slug });
  }
  return [...found.values()];
}

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

async function discover() {
  const path = "data/sf/ats.json";
  const ats: Record<string, Board> = JSON.parse(readFileSync(path, "utf8"));
  const read = client(AbortSignal.timeout(900000));
  const targets = (orgs as Org[]).filter((o) => o.kind === "company" && !ats[o.id]);
  const added: Record<string, Board> = {};
  const taken = new Set(Object.values(ats).map((b) => b.provider + ":" + b.slug.toLowerCase()));
  let checked = 0;
  await pool(targets, async (org) => {
    const site = org.links.website ?? (org.domain ? "https://" + org.domain : undefined);
    const tried = new Set<string>();
    async function accept(board: Board, requireIdentity: boolean) {
      const key = board.provider + ":" + board.slug.toLowerCase();
      // A board another company already uses (a parent, a sibling fund) is not this one's.
      if (tried.has(key) || taken.has(key)) return false;
      tried.add(key);
      try {
        const result = await feed(board, read);
        if (requireIdentity && !(result.identity && matchesEmployer(org, board, result))) return false;
        added[org.id] = requireIdentity ? board : { ...board, linked: true };
        console.log(org.id, "→", board.provider, board.slug, result.jobs.length, "jobs");
        return true;
      } catch {
        return false;
      }
    }
    if (site) {
      const base = site.replace(/\/$/, "");
      for (const suffix of PATHS) {
        const boards = linked(await page(base + suffix));
        // Prefer a board whose slug resembles the company; else take the only one.
        const names = [org.id, org.name, org.domain?.split(".")[0] ?? ""].map(normalize);
        boards.sort(
          (a, b) => Number(names.includes(normalize(b.slug))) - Number(names.includes(normalize(a.slug))),
        );
        let done = false;
        for (const board of boards) if (!done && (done = await accept(board, false))) break;
        if (done) break;
      }
    }
    if (!added[org.id]) {
      const guesses = new Set([org.id, normalize(org.name), org.domain?.split(".")[0]].filter(Boolean) as string[]);
      for (const slug of guesses) if (await accept({ provider: "greenhouse", slug }, true)) break;
    }
    if (++checked % 50 === 0) console.log(checked, "/", targets.length);
  });
  const merged = Object.fromEntries(Object.entries({ ...ats, ...added }).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(path, JSON.stringify(merged, null, 2) + "\n");
  console.log(Object.keys(added).length, "boards added;", Object.keys(merged).length, "total");
}
void discover();
