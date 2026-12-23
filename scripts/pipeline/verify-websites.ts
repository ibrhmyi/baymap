import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { street } from "../../src/lib/schema";
import maildrops from "../../data/sf/maildrops.json";
// Check a saved company page for public office evidence before manual approval.
export function addresses(html: string) {
  const plain = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>|&nbsp;/gi, " ")
    .replace(/\s+/g, " ");
  const hits = plain.matchAll(
    /\b(\d{1,5} [\w. -]{1,45}? (?:street|st|avenue|ave|boulevard|blvd|drive|dr|plaza|plz))\b.{0,42}?San Francisco\b/gi,
  );
  return [...new Set(Array.from(hits, (m) => m[1]))].filter(
    (a) => !maildrops.some((b) => street(a) === street(b)),
  );
}
// Review a single organization's published contact information. Matches
// stay in the private review directory until somebody confirms the office.
async function checkWebsite(domain: string) {
  if (!/^(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i.test(domain))
    throw Error("Supply an organization domain");
  const dir = "review/websites/" + domain;
  mkdirSync(dir, { recursive: true });
  const paths = ["", "contact", "about", "careers", "legal"];
  async function check(page: string) {
    const url = "https://" + domain + "/" + page;
    const file = dir + "/" + (page || "home") + ".html";
    if (!existsSync(file)) {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(8000),
        headers: { accept: "text/html" },
      });
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("text/html")
      )
        return;
      writeFileSync(file, await response.text());
    }
    console.log(url, addresses(readFileSync(file, "utf8")));
  }
  for (let i = 0; i < paths.length; i += 4) {
    const results = await Promise.allSettled(paths.slice(i, i + 4).map(check));
    for (const result of results)
      if (result.status === "rejected") console.warn(result.reason.message);
  }
}
if (process.argv[1]?.endsWith("verify-websites.ts")) {
  const input = process.argv[2];
  if (input?.endsWith(".html"))
    console.log(addresses(readFileSync(input, "utf8")));
  else if (input) void checkWebsite(input);
  else throw Error("Provide a company domain or cached HTML file");
}
