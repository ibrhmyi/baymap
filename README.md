# BayMap

San Francisco tech, building by building, floor by floor.

## Development

Run `npm ci` and `npm run dev` from this directory with Node 20. `npm run build:baymap` exports the site deployed at https://baymap.org (iyildiz.me/baymap redirects there).

## Updating the directory

- `npx tsx scripts/pipeline/01-import-v1.ts <legacy-catalog.json>` normalizes the legacy records into the local review queue. Filing addresses and city-only records need independent evidence.
- `npx tsx scripts/pipeline/verify-websites.ts <domain>` checks one organization's public pages and caches HTML under `review/`. A saved HTML file also works as input. Review matches before changing `data/sf/records.json`.
- Keep current office or signed lease evidence for verified locations. For registered locations, record an active SF business location ID and confirm commercial use. Include the EAS point, land-use fields, building source identifier, height and unbuffered geometry in `data/sf/footprints.json`. Tall buildings and landmarks also require an override.
- `npx tsx scripts/pipeline/add-companies.ts batch.json` adds a reviewed list of companies, each with an active city registration or a page that states its address. It refuses homes, mail services and virtual offices (`maildrops.json`, `virtual-offices.json`). After `npm run data:report`, run `cut-city.ts` to clear the background city under new buildings, then `facts.ts --new` and `massing.ts <building ids>` for their age and shape, and report again.
- `npm run data:logos` produces local WebP marks and fallback initials. `npm run data:report` validates the directory, checks budgets and writes the public JSON. The production build runs the same validation.

The map marks suite-derived floors and approximate floor counts with a tilde. A company whose floor no source names is listed at its building as "Floor not confirmed", with no tenant band. `data/sf/unfloored.json` (written by the build) lists them. `data/sf/held.json` keeps a company off the map and says why.

## Checks

Run `npm test`, `npm run build`, then `npm run test:e2e`. Playwright uses Chromium with SwiftShader and needs access to OpenFreeMap. Install the browser with `npx playwright install chromium --only-shell`.

Open `/?benchmark=1` to measure a five-second camera move. Keep the tab visible and let the camera finish. The readout counts MapLibre render events. The device targets are 60 fps on M1 MacBook Air and at least 30 fps in iPhone 12 Safari.

## Sources

- [SF registered locations](https://data.sf.gov/d/g8m3-pdis) · [Moraine office records](https://morainecre.com/resources/research/sf-ai-office-map/data/tenants.csv)
- [SF addresses](https://data.sf.gov/d/3mea-di5p) · [Land use](https://data.sf.gov/d/c5ge-t6pj) · [Building footprints](https://data.sf.gov/d/ynuv-fyni) · [Tall Building Inventory](https://data.sf.gov/d/5kya-mfst) · [Analysis neighborhoods](https://data.sf.gov/d/j2bu-swwd)
- Map and building data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Tiles by [OpenFreeMap](https://openfreemap.org/). Marks from [Simple Icons](https://simpleicons.org/) and [Lobe Icons](https://icons.lobehub.com/).

## License

Code is licensed under the [MIT License](LICENSE). Map, building, and directory data retain their respective source licenses noted above.
