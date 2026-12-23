// Assemble the BayMap deployment (baymap.org): the static export as is,
// plus a sitemap and robots.txt.
import { existsSync, readdirSync } from "node:fs";
import { cp, readdir, readFile, rm, writeFile } from "node:fs/promises";

const output = "site";
await rm(output, { recursive: true, force: true });
// Next's assets and every folder of public/ (data, logos, terrain, city...)
// come with the export. An explicit list once left the terrain tiles out
// of the deployment, and the map quietly fell back to flat ground.
await cp("out", output, { recursive: true });
if (!existsSync(output + "/terrain") || !existsSync(output + "/city"))
  throw new Error("terrain or city tiles missing from the export");

// A sitemap of every exported page, so search engines find each company,
// building and district profile; robots.txt points to it.
const assets = [
  "_next",
  "og",
  "404",
  ...readdirSync("public", { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name),
];
const brand = await readFile("src/lib/brand.ts", "utf8");
const domain = /domain:\s*"([^"]+)"/.exec(brand)?.[1];
if (!domain) throw new Error("brand.domain not found");
const origin = "https://" + domain;
const today = new Date().toISOString().slice(0, 10);
const pages = ["/"];
async function walk(dir, path) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || (path === "/" && assets.includes(entry.name)))
      continue;
    const sub = dir + "/" + entry.name;
    if (existsSync(sub + "/index.html")) pages.push(path + entry.name + "/");
    await walk(sub, path + entry.name + "/");
  }
}
await walk(output, "/");
const priority = (p) =>
  p === "/" ? "1.0" : p.startsWith("/d/") ? "0.7" : p.startsWith("/b/") ? "0.5" : "0.6";
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages
    .map(
      (p) =>
        `  <url><loc>${origin}${p}</loc><lastmod>${today}</lastmod><priority>${priority(p)}</priority></url>`,
    )
    .join("\n") +
  "\n</urlset>\n";
await writeFile(output + "/sitemap.xml", xml);
await writeFile(
  output + "/robots.txt",
  `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
);
console.log("sitemap.xml", pages.length, "pages");
