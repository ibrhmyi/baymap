import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { gzipSync } from "node:zlib";
import type { Map as CityMap } from "maplibre-gl";
import { orgs, tenancies } from "../public/data/sf/orgs.json";
import { LANDMARK_PINS } from "../src/lib/landmarkPins";

declare global {
  interface Window {
    cityMap: CityMap;
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    window.addEventListener("baymap:ready", (event) => {
      window.cityMap = (event as CustomEvent).detail;
    }),
  );
});

async function accessible(page: Page) {
  // Measure settled colours, not a panel or tab caught mid-fade.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) =>
          a.playState !== "running" ||
          !Number.isFinite(Number(a.effect?.getComputedTiming().endTime)),
      ),
  );
  const report = await new AxeBuilder({ page })
    // The WebGL canvas and its floating labels are decorative over the map.
    .exclude(".maplibregl-canvas-container")
    .analyze();
  const issues = report.violations
    .filter((v) => ["critical", "serious"].includes(v.impact ?? ""))
    .map((v) => [
      v.id,
      v.nodes.slice(0, 3).map((n) => [n.target, n.any.map((a) => a.message)]),
    ]);
  expect(issues).toEqual([]);
}

const directory = (page: Page) =>
  page.getByRole("complementary", { name: "Organization directory" });

test("the map loads fast, credits its data and ships a small bundle", async ({
  page,
}) => {
  const scripts = new Map<string, Promise<number>>();
  page.on("response", (response) => {
    if (
      response.request().resourceType() === "script" &&
      response.url().includes("/_next/")
    )
      scripts.set(
        response.url(),
        response.body().then((bytes) => gzipSync(bytes).length),
      );
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    new PerformanceObserver((entries) => {
      const entry = entries.getEntries().at(-1);
      if (entry) document.documentElement.dataset.lcp = String(entry.startTime);
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto("/");
  await expect(directory(page).locator('[data-row="anthropic"]')).toBeVisible();
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page.locator(".map-credit")).toContainText("OpenStreetMap");
  await page.waitForFunction(() => window.cityMap?.loaded());
  await expect(page.locator(".badge.org").first()).toBeVisible();
  await page.waitForTimeout(2000);
  const lcp = await page.evaluate(() =>
    Number(document.documentElement.dataset.lcp),
  );
  console.log("LCP (ms)", lcp);
  expect(lcp).toBeLessThanOrEqual(2500);
  expect(errors).toEqual([]);
  const bytes = (await Promise.all(scripts.values())).reduce((a, b) => a + b, 0);
  console.log("Compressed client JS", bytes);
  expect(bytes).toBeLessThan(450000);
});

test("static profiles, search, Escape and the directory toggle", async ({
  page,
  request,
}) => {
  const html = await (await request.get("/anthropic/")).text();
  expect(html).toContain("Anthropic");
  expect(html).toContain('property="og:image"');
  await page.goto("/");
  const opened = await page.evaluate(() => performance.timeOrigin);
  await expect(directory(page).locator("[data-row]").first()).toBeVisible();
  await page.keyboard.press("/");
  await page.keyboard.type("anthropic");
  await expect(page.locator("#match-0")).toContainText("Anthropic");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/anthropic\/$/);
  await expect(page.getByRole("heading", { name: "Anthropic" })).toBeVisible();
  await accessible(page);
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/");
  await expect(directory(page)).toBeVisible();
  // Client-side navigation only: the document never reloaded.
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(opened);
  await page.keyboard.press("[");
  await expect(directory(page).locator("[data-row]")).toHaveCount(0);
  await page.keyboard.press("[");
  await expect(directory(page).locator("[data-row]").first()).toBeVisible();
  await accessible(page);
  // Former SF companies are searchable but say why they are not on the map.
  await page.keyboard.press("/");
  await page.keyboard.type("Sunverge");
  await expect(page.locator("#matches")).toContainText(
    "No current SF office on record",
  );
});

test("landmark search, sharing and navigation keep a single history entry", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(directory(page).locator("[data-row]").first()).toBeVisible();
  await page.keyboard.press("/");
  await page.locator("#search").fill("Golden Gate Bridge");
  await expect(page.locator("#match-0")).toContainText("Golden Gate Bridge");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?landmark=golden-gate$/);
  await expect(directory(page)).toBeHidden();
  await page.waitForFunction(() => window.cityMap?.getCenter().lng < -122.47);
  await page.getByRole("button", { name: "Rotate landmark view" }).click();
  await expect
    .poll(() => page.evaluate(() => window.cityMap.getBearing()))
    .toBeCloseTo(98);
  await expect(page).toHaveURL(/&bearing=98$/);
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\?landmark=bay-bridge$/);
  await expect(page.getByRole("heading", { name: "Bay Bridge" })).toBeVisible();
  await page.getByRole("button", { name: "Copy landmark link" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Link copied" }),
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    page.url(),
  );
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/");
  await expect(directory(page)).toBeVisible();
  await page.goForward();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Bay Bridge" })).toBeVisible();
  await page.getByRole("button", { name: "Close landmark" }).click();
  await expect(directory(page)).toBeVisible();
});

test("the landmark gallery jumps between scenes without leaving the viewer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Opened on the last landmark, so the right arrow has to wrap round.
  const last = LANDMARK_PINS.at(-1)!;
  const shared = new RegExp(`landmark=${last.id.replace("lm-", "")}$`);
  await page.goto(`/?landmark=${last.id.replace("lm-", "")}`);
  const browse = page.getByRole("button", { name: "Browse landmarks" });
  const gallery = page.getByRole("dialog");
  await browse.click();
  await expect(gallery.getByRole("button", { name: last.name })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(gallery.getByRole("button", { name: /Golden Gate Bridge/ })).toBeFocused();
  await expect(page).toHaveURL(shared);
  await page.keyboard.press("Escape");
  await expect(gallery).toBeHidden();
  await expect(browse).toBeFocused();
  await expect(page).toHaveURL(shared);
  await browse.click();
  await gallery.getByRole("button", { name: /Painted Ladies/ }).click();
  await expect(page).toHaveURL(/landmark=painted-ladies$/);
  await expect(gallery).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(directory(page)).toBeVisible();
});

test("the camera stands on the hill, from a shared link and after a flight", async ({ page }) => {
  // Rothy's is 74 m up in Pacific Heights: aimed at sea level, the camera
  // ended up inside the hill.
  await page.goto("/rothys/");
  const offGround = () => page.evaluate(() => {
    const map = window.cityMap;
    if (!map?.loaded() || map.isMoving()) return Infinity;
    const ground = map.queryTerrainElevation(map.getCenter()) ?? 0;
    return ground < 30 ? Infinity : Math.abs(ground - map.getCenterElevation());
  });
  await expect.poll(offGround, { timeout: 90_000 }).toBeLessThan(2);
  await page.evaluate(() => window.cityMap.flyTo({
    center: [-122.40583, 37.80238], zoom: 16.5, duration: 600, essential: true,
  }));
  await expect.poll(offGround, { timeout: 90_000 }).toBeLessThan(2);
});

test("Alcatraz fits its long shore after a phone rotation and opens the lighthouse", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?landmark=alcatraz");
  await expect(page.getByRole("heading", { name: "Alcatraz Island" })).toBeVisible();
  const ready = () => page.waitForFunction(() =>
    window.cityMap?.loaded() && !window.cityMap.isMoving(),
  );
  await ready();
  await accessible(page);
  const portrait = await page.evaluate(() => window.cityMap.getZoom());
  await page.getByRole("button", { name: "Rotate landmark view" }).click();
  await expect(page).toHaveURL(/landmark=alcatraz&bearing=-22$/);
  await ready();
  const across = await page.evaluate(() => window.cityMap.getZoom());
  expect(across).toBeLessThan(portrait);
  expect(across).toBeGreaterThan(portrait - 0.6);
  await page.getByRole("button", { name: "Close-up" }).click();
  await expect(page).toHaveURL(/landmark=alcatraz&detail=1$/);
  await expect(page.getByText("Lighthouse and cellhouse", { exact: true })).toBeVisible();
  await ready();
  expect(await page.evaluate(() => window.cityMap.getZoom())).toBeGreaterThan(portrait);
  await page.getByRole("button", { name: "Browse landmarks" }).click();
  const gallery = page.getByRole("dialog");
  await expect(gallery.getByRole("button", { name: /Alcatraz Island/ })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(gallery.getByRole("button", { name: /Bay Bridge/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/landmark=bay-bridge$/);
});

test("a shared Chase Center stop keeps its pivot through rotation and clears on exit", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?landmark=chase-center&detail=1&spot=terrace&bearing=170");
  const ready = () => page.waitForFunction(() =>
    window.cityMap?.loaded() && !window.cityMap.isMoving(),
  );
  await ready();
  const stops = page.getByRole("group", { name: "Close-up views" });
  await expect(stops.getByRole("button", { name: "Terrace", pressed: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.cityMap.getCenterElevation())).toBeGreaterThan(26);
  expect(await page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(170);
  await accessible(page);
  await stops.getByRole("button", { name: "Spheres" }).click();
  await expect(page).toHaveURL(/detail=1&spot=spheres$/);
  await expect(page.getByText("Seeing spheres · Olafur Eliasson")).toBeVisible();
  await ready();
  await expect.poll(() => page.evaluate(() => window.cityMap.getCenterElevation())).toBeLessThan(10);
  await page.getByRole("button", { name: "Rotate landmark view" }).click();
  await expect(page).toHaveURL(/spot=spheres&bearing=-12$/);
  await ready();
  expect(await page.evaluate(() => window.cityMap.getCenter().lng)).toBeCloseTo(-122.386545, 5);
  await page.getByRole("button", { name: "Wide view" }).click();
  await expect(page).toHaveURL(/landmark=chase-center$/);
  await expect(stops).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.cityMap.getCenterClampedToGround())).toBe(true);
});

test("the ballpark opens on the board and rotates around the waterfront arcade", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?landmark=oracle-park&detail=1&spot=board");
  await page.waitForFunction(() => window.cityMap?.loaded() && !window.cityMap.isMoving());
  const stops = page.getByRole("group", { name: "Close-up views" });
  await expect(stops.getByRole("button", { name: "Board", pressed: true })).toBeVisible();
  expect(await page.evaluate(() => window.cityMap.getCenter().lng)).toBeCloseTo(-122.388287, 5);
  await stops.getByRole("button", { name: "Cove" }).click();
  await expect(page.getByText("Levi’s Landing · McCovey Cove")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(-26);
  await page.getByRole("button", { name: "Rotate landmark view" }).click();
  await expect(page).toHaveURL(/spot=cove&bearing=10$/);
  await expect.poll(() => page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(10);
  expect(await page.evaluate(() => window.cityMap.getCenter().lat)).toBeCloseTo(37.777866, 5);
});

test("Oracle Park close-ups retain their subject through a rotation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?landmark=oracle-park&detail=1&spot=bleachers");
  const stops = page.getByRole("group", { name: "Close-up views" });
  await expect(stops.getByRole("button", { name: "Bleachers", pressed: true })).toBeVisible();
  await page.waitForFunction(() => window.cityMap?.loaded() && !window.cityMap.isMoving());
  await stops.getByRole("button", { name: "Cove" }).click();
  await expect(page).toHaveURL(/detail=1&spot=cove$/);
  await expect(stops.getByRole("button", { name: "Cove", pressed: true })).toBeVisible();
  await page.getByRole("button", { name: "Rotate landmark view" }).click();
  await expect(page).toHaveURL(/spot=cove&bearing=10$/);
  await expect.poll(() => page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(10);
  expect(await page.evaluate(() => window.cityMap.getCenter().lng)).toBeCloseTo(-122.388798, 5);
  await page.getByRole("button", { name: "Wide view" }).click();
  await expect(page).toHaveURL(/landmark=oracle-park$/);
  await expect(stops).toHaveCount(0);
});

test("Golden Gate close-ups move from the cable saddles to Fort Point", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?landmark=golden-gate&detail=1&spot=cables&bearing=-46");
  const stops = page.getByRole("group", { name: "Close-up views" });
  await expect(stops.getByRole("button", { name: "Cables", pressed: true })).toBeVisible();
  await page.waitForFunction(() => window.cityMap?.loaded() && !window.cityMap.isMoving());
  const altitude = () => page.evaluate(() => window.cityMap.getCenterElevation());
  await expect.poll(altitude).toBeGreaterThan(200);
  await stops.getByRole("button", { name: "Fort Point" }).click();
  await expect(page).toHaveURL(/detail=1&spot=fort$/);
  await expect.poll(altitude).toBeLessThan(25);
  await page.getByRole("button", { name: "Rotate landmark view" }).click();
  await expect(page).toHaveURL(/spot=fort&bearing=-72$/);
  await expect.poll(() => page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(-72);
  expect(await page.evaluate(() => window.cityMap.getCenter().lat)).toBeCloseTo(37.8105656, 5);
  await page.getByRole("button", { name: "Wide view" }).click();
  await expect(page).toHaveURL(/landmark=golden-gate$/);
  await expect.poll(() => page.evaluate(() => window.cityMap.getCenterClampedToGround())).toBe(true);
});

test("SFMOMA close-ups retain their subject through a rotation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?landmark=sfmoma&detail=1&spot=wave");
  const stops = page.getByRole("group", { name: "Close-up views" });
  await expect(stops.getByRole("button", { name: "Wave", pressed: true })).toBeVisible();
  await page.waitForFunction(() => window.cityMap?.loaded() && !window.cityMap.isMoving());
  await stops.getByRole("button", { name: "Third St" }).click();
  await expect(page).toHaveURL(/detail=1&spot=third$/);
  await expect(stops.getByRole("button", { name: "Third St", pressed: true })).toBeVisible();
  await page.getByRole("button", { name: "Rotate landmark view" }).click();
  await expect(page).toHaveURL(/spot=third&bearing=81$/);
  await expect.poll(() => page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(81);
  expect(await page.evaluate(() => window.cityMap.getCenter().lng)).toBeCloseTo(-122.401041, 5);
  await page.getByRole("button", { name: "Wide view" }).click();
  await expect(page).toHaveURL(/landmark=sfmoma$/);
  await expect(stops).toHaveCount(0);
});

test("a close-up link orbits the clock and releases the elevated camera", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?landmark=ferry-building&detail=1&bearing=-92");
  const wide = page.getByRole("button", { name: "Wide view" });
  const close = page.getByRole("button", { name: "Close-up" });
  const clamped = () => page.evaluate(() => window.cityMap.getCenterClampedToGround());
  await expect(wide).toBeVisible();
  await expect(page.getByText("Clock tower", { exact: true })).toBeVisible();
  await expect.poll(clamped).toBe(false);
  const elevation = await page.evaluate(() => window.cityMap.getCenterElevation());
  expect(elevation).toBeGreaterThan(40);
  await page.getByRole("button", { name: "Rotate landmark view" }).click();
  await expect(page).toHaveURL(/bearing=-32/);
  await expect.poll(() => page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(-32);
  await expect.poll(() => page.evaluate(() => window.cityMap.getCenterElevation())).toBeGreaterThan(40);
  await wide.click();
  await expect(page).toHaveURL(/landmark=ferry-building$/);
  await expect.poll(clamped).toBe(true);
  await close.click();
  await expect(page).toHaveURL(/detail=1/);
  await page.keyboard.press("ArrowRight");
  await expect(close).toBeVisible();
  await expect.poll(clamped).toBe(true);
  await page.keyboard.press("ArrowLeft");
  await expect(close).toBeVisible();
  await expect(page).toHaveURL(/landmark=ferry-building$/);
  await close.click();
  await page.keyboard.press("Escape");
  await expect.poll(clamped).toBe(true);
  await expect(directory(page)).toBeVisible();
});

test("a company pin opens the company, on its headquarters", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForFunction(() => window.cityMap?.loaded());
  const pin = page.locator(".badge.org").filter({ hasText: /^Anthropic/ });
  await expect(pin).toBeVisible();
  await pin.click();
  await expect(page).toHaveURL(/\/anthropic\/$/);
  await expect(page.getByRole("heading", { name: "Anthropic" })).toBeVisible();
  await expect(page.getByRole("region", { name: "3D building viewer" })).toBeVisible();
  await expect(page.getByText("View in 3D")).toHaveCount(0);
});

test("a picture in the gallery points out its landmark on the map", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.cityMap?.loaded());
  await page.getByRole("tab", { name: "Landmarks" }).click();
  const lit = page.locator(".badge.landmark.is-selected:not(.is-leaving)");
  await directory(page).getByRole("button", { name: /^Salesforce Tower/ }).hover();
  await expect(lit).toHaveText(/^Salesforce Tower/);
  await directory(page).getByRole("button", { name: /^Bay Bridge/ }).hover();
  await expect(lit).toHaveCount(0);
});

/** Companies at 303 Second Street, which change as the data does. */
const secondStreet = tenancies.filter(
  (t) => t.buildingId === "b-303-2nd-st" && t.role !== "former",
).length;

test("a shared pin opens the building and Back restores its tenants", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForFunction(() => window.cityMap?.loaded());
  await page.evaluate(() => {
    window.cityMap.jumpTo({ center: [-122.39554, 37.78536], zoom: 16.6 });
  });
  // Its accessible name carries the address, which the pin itself no longer shows.
  const pin = page.locator('.badge.org[aria-label*="303 2nd St"]');
  await expect(pin.locator("img")).toHaveCount(2);
  await expect(pin.locator(".pin-name")).toHaveText("DoorDash · Reddit");
  await expect(pin.locator(".pin-more")).toHaveText("+" + (secondStreet - 2));
  await pin.click();
  const tenants = directory(page).locator("[data-row]");
  await expect(page).toHaveURL("/b/303-2nd-st/");
  await expect(tenants).toHaveCount(secondStreet);
  for (const id of ["doordash", "reddit"]) {
    await directory(page).locator(`[data-row="${id}"]`).click();
    await expect(page).toHaveURL(`/${id}/`);
    await expect(page.locator(`.office-sign[data-tenant="${id}"]`)).toBeVisible();
    if (id === "doordash") await directory(page).locator(".back").click();
    else await page.goBack();
    await expect(page).toHaveURL("/b/303-2nd-st/");
    await expect(tenants).toHaveCount(secondStreet);
  }
  await page.goBack();
  await expect(page).toHaveURL("/");
});

test("named tenants keep their building parent across reloads and direct links", async ({ page }) => {
  await page.goto("/");
  await directory(page).locator('[data-row="doordash"]').click();
  await expect(page).toHaveURL("/doordash/");
  await page.goBack();
  await expect(page).toHaveURL("/b/303-2nd-st/");
  await page.goForward();
  await expect(page).toHaveURL("/doordash/");
  await page.reload();
  const back = directory(page).locator(".back");
  await expect(back).toContainText(`303 Second Street (${secondStreet})`);
  await page.waitForFunction(() => window.cityMap);
  const sameMap = await page.evaluateHandle(() => window.cityMap);
  await back.click();
  await expect(page).toHaveURL("/b/303-2nd-st/");
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(directory(page).locator('[data-row="anthropic"]')).toBeVisible();
  await page.goForward();
  await page.goForward();
  await expect(directory(page).getByRole("heading", { name: "DoorDash" })).toBeVisible();
  // The history from before the reload plays back on the same map.
  expect(await sameMap.evaluate((map) => map === window.cityMap)).toBe(true);
  await page.goto("/reddit/");
  await expect(back).toContainText(`303 Second Street (${secondStreet})`);
  await back.click();
  await expect(page).toHaveURL("/b/303-2nd-st/");
  await expect(directory(page).locator("[data-row]")).toHaveCount(secondStreet);
});

test("hiring: directory tab, profile count and job list agree", async ({
  page,
}) => {
  const company = orgs.find((o) => o.id === "anthropic")!;
  const site = tenancies.find((t) => t.orgId === company.id && t.primary)!;
  await page.goto("/");
  await page.waitForFunction(() => window.cityMap?.loaded());
  const tab = directory(page).getByRole("tab", { name: /Hiring/ });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const row = directory(page).locator('[data-row="anthropic"]');
  await expect(row).toContainText(String(company.roles));
  await expect
    .poll(() =>
      page.evaluate(
        (id) => window.cityMap.getFeatureState({ source: "buildings", id }).hiring,
        site.buildingId,
      ),
    )
    .toBe(true);
  await row.click();
  await expect(page.getByRole("link", { name: /Careers \(\d+\)/ })).toContainText(
    String(company.roles),
  );
  await expect(page.locator(".jobs")).toContainText(
    "Hiring in SF · " + company.roles + " roles",
  );
});

test("hiring filters never lead to an empty list", async ({ page }) => {
  const jobs = page.locator(".jobs");
  const total = orgs.find((o) => o.id === "anthropic")!.roles;
  await page.goto("/anthropic/");
  const all = jobs.getByRole("button", { name: /^All Roles/ });
  await expect(all).toContainText(String(total));
  await page.waitForFunction(() => window.cityMap?.loaded());
  const modes = jobs.getByRole("group", { name: /work mode/ });
  for (let i = 0; i < (await modes.getByRole("button").count()); i++) {
    const mode = modes.getByRole("button").nth(i);
    await mode.evaluate((e: HTMLElement) => e.click());
    // Every mode offered narrows the list, and what stays enabled has roles.
    await expect(all).not.toContainText(String(total));
    const open = jobs.locator(".fam-pill:enabled span");
    for (const n of await open.allTextContents())
      expect(Number(n)).toBeGreaterThan(0);
    await mode.evaluate((e: HTMLElement) => e.click());
  }
  await jobs.getByRole("searchbox").fill("zzqx");
  await expect(jobs.getByRole("status")).toHaveText("No roles for “zzqx”");
  await jobs
    .getByRole("button", { name: `Show all ${total} roles` })
    .evaluate((e: HTMLElement) => e.click());
  await expect(jobs.getByRole("searchbox")).toHaveValue("");
  await expect(jobs.locator(".posting-row").first()).toBeVisible();
});

test("the cross in search clears the words first, then closes", async ({ page }) => {
  await page.goto("/");
  const field = page.getByRole("combobox", { name: "Search BayMap" });
  await field.fill("zzqx");
  await expect(page.locator("#matches")).toContainText("Nothing in San Francisco");
  await page.getByRole("button", { name: "Clear search" }).evaluate((e: HTMLElement) => e.click());
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
  await page.getByRole("button", { name: "Close search" }).evaluate((e: HTMLElement) => e.click());
  await expect(page.locator("#matches")).toHaveCount(0);
});

test("the hiring directory counts what each filter leaves and offers a way out", async ({ page }) => {
  const list = directory(page);
  const press = (e: HTMLElement) => e.click();
  await page.goto("/");
  await list.getByRole("tab", { name: /Hiring/ }).evaluate(press);
  const pills = list.locator(".dir-filter-pills button");
  await pills.filter({ hasText: "Internship" }).evaluate(press);
  const engineering = pills.filter({ hasText: "Engineering" });
  const left = Number(await engineering.locator("span").textContent());
  expect(left).toBeGreaterThan(0);
  await engineering.evaluate(press);
  await expect(list.getByRole("tab", { name: /Hiring/ })).toContainText(String(left));
  // No investor lists jobs, so the filters give way to one button.
  await page.getByRole("tab", { name: "VCs", exact: true }).evaluate(press);
  await expect(list.getByRole("status")).toHaveText(/No San Francisco roles/);
  await expect(pills).toHaveCount(0);
  await list.getByRole("button", { name: /^Show all/ }).evaluate(press);
  await expect(list.locator("[data-row]").first()).toBeVisible();
});

test("profile share previews and downloads the current card and retains its link", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/anthropic/");
  await expect(page.getByRole("heading", { name: "Anthropic" })).toBeVisible();
  await page.waitForFunction(() => window.cityMap?.loaded() && !window.cityMap.isMoving());
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const card = page.getByRole("dialog", { name: "Share Anthropic" });
  await expect(card.locator("img")).toBeVisible();
  const download = page.waitForEvent("download");
  await card.getByRole("link", { name: "Download postcard" }).click();
  expect((await download).suggestedFilename()).toBe("BayMap - Anthropic.png");
  await page.getByRole("button", { name: "Copy link" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "https://baymap.org/anthropic/",
  );
});

test("a secondary office survives reload and Back", async ({ page }) => {
  await page.goto("/anthropic/");
  const other = page.locator(".other");
  await expect(other).toContainText("500 Howard St");
  // The page is prerendered; its buttons answer once the map has started.
  await page.waitForFunction(() => window.cityMap);
  await other.getByRole("button", { name: /300 Howard/ }).click();
  await expect(page).toHaveURL(/\/anthropic\/\?office=/);
  const url = page.url();
  await page.reload();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole("heading", { name: "Anthropic" })).toBeVisible();
  // Anthropic has 300 Howard to itself, so no building page stands between.
  await page.goBack();
  await expect(page).toHaveURL(/\/anthropic\/$/);
});

test("About is reachable and Back returns to the profile", async ({ page }) => {
  await page.goto("/");
  const region = page.getByRole("button", { name: "BayMap region" });
  await region.click();
  await expect(page.locator(".regions")).toContainText("San Francisco");
  await expect(page.locator(".regions")).toContainText("San Jose Coming soon");
  await expect(page.locator(".regions a")).toHaveCount(0);
  await region.click();
  await expect(directory(page).getByRole("tab", { name: /^All\s*\d+/ })).toBeVisible();
  await expect(directory(page).getByText(/All SF|In view/)).toHaveCount(0);
  await page.getByRole("tab", { name: "VCs", exact: true }).click();
  await expect(directory(page).getByRole("tab", { name: /^VCs\s*\d+/ })).toBeVisible();
  await page.getByRole("tab", { name: "All", exact: true }).click();
  await directory(page).locator('[data-row="anthropic"]').click();
  await expect(page).toHaveURL(/\/anthropic\/$/);
  await page.getByRole("button", { name: "About BayMap and map sources" }).click();
  await page.getByRole("link", { name: /About & sources/ }).click();
  await expect(page.locator("h1")).toContainText("About");
  await page.goBack();
  await expect(page).toHaveURL(/\/anthropic\/$/);
  await expect(page.getByRole("heading", { name: "Anthropic" })).toBeVisible();
});

test("mobile: the sheet snaps, tabs scroll and the credit stays visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const main = page.locator("main");
  await expect(main).toHaveAttribute("data-detent", "peek");
  await expect(page.locator(".map-credit")).toBeInViewport();
  const handle = page.locator(".handle");
  for (const detent of ["half", "full", "peek"]) {
    await handle.click();
    await expect(main).toHaveAttribute("data-detent", detent);
  }
  const tabs = page.getByRole("tablist", { name: "Organization categories" });
  await expect(tabs.getByRole("tab", { name: "Landmarks" })).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await tabs.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await accessible(page);
});

test("the directory works without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      return type.includes("webgl")
        ? null
        : Reflect.apply(context, this, [type, ...args]);
    } as typeof context;
  });
  await page.goto("/");
  await directory(page).locator('[data-row="anthropic"]').click();
  await expect(page.getByRole("heading", { name: "Anthropic" })).toBeVisible();
  await page.getByRole("tab", { name: "Landmarks" }).click();
  const previews = directory(page).locator(".landmark-preview img");
  await expect(previews).toHaveCount(LANDMARK_PINS.length);
  await previews.first().click();
  await expect(page.locator(".scene-still")).toHaveJSProperty("naturalWidth", 720);
  await expect(page.getByRole("button", { name: "Rotate landmark view" })).toBeDisabled();
  await page.getByRole("button", { name: "Close landmark" }).click();
  await expect(previews.first()).toBeVisible();
});

test("unknown pages show the not-found page", async ({ page }) => {
  const res = await page.goto("/no-such-company/");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Open the map" })).toBeVisible();
  // A guessed or outdated address offers the page it meant.
  await page.goto("/company/open-ai/");
  await expect(page.locator(".nearest li")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /^OpenAI/ })).toHaveAttribute("href", "/openai/");
  // The broken link's slug becomes a search, opened already typed.
  await page.goto("/stripe-inc/");
  await page.getByRole("link", { name: "Search the map for “stripe”" }).click();
  await expect(page.getByRole("combobox", { name: "Search BayMap" })).toHaveValue(
    "stripe",
  );
  await expect(page.locator("#match-0")).toContainText("Stripe");
});

test("a campus selects every building it occupies", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.waitForFunction(() => window.cityMap?.loaded());
  await page.keyboard.press("/");
  await page.keyboard.type("Y Combinator");
  await expect(page.locator("#match-0")).toContainText("Y Combinator");
  await page.keyboard.press("Enter");
  // The opening map can still be idle before the flight to the campus starts.
  await page.waitForFunction(() => {
    const map = window.cityMap;
    return map.getZoom() > 15 && !map.isMoving() && map.loaded();
  });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const map = window.cityMap;
        return Array.from(
          new Set(
            map
              .queryRenderedFeatures({ layers: ["selected-shell"] })
              .map((f) => f.properties.id),
          ),
        ).sort();
      }),
    )
    .toEqual(["b-560-20th-st", "b-580-20th-st"]);
  expect(errors).toEqual([]);
});

test("3D office navigation preserves the chosen address and profile history", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/anthropic/");
  const viewer = page.getByRole("region", { name: "3D building viewer" });
  await expect(viewer).toBeVisible();
  await expect(directory(page)).toBeVisible();
  await page.waitForFunction(() => window.cityMap?.loaded() && !window.cityMap.isMoving());
  const bearing = () => page.evaluate(() => window.cityMap.getBearing());
  const start = await bearing();
  await page.getByRole("button", { name: /Turn the view/ }).click();
  await expect.poll(bearing).toBeCloseTo(start + 60);
  await page.getByRole("button", { name: "Next office" }).click();
  await expect(directory(page).locator(".location")).toContainText("400 Howard St");
  await page.keyboard.press("ArrowLeft");
  await expect(directory(page).locator(".location")).toContainText("500 Howard St");
  // It has 300 Howard to itself, so no building page comes between.
  await page.getByRole("button", { name: "Previous office" }).click();
  await expect(directory(page).locator(".location")).toContainText("300 Howard St");
  await expect(page).toHaveURL(/office=300-howard-st$/);
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("https://baymap.org/anthropic/?office=300-howard-st");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/anthropic\/$/);
  await expect(directory(page)).toBeVisible();
  await page.goForward();
  await page.reload();
  await expect(viewer).toBeVisible();
  await expect(directory(page).locator(".location")).toContainText("300 Howard St");
  await expect(page).toHaveURL(/\?office=300-howard-st$/);
  await directory(page).getByRole("button", { name: "Close", exact: true }).click();
  await expect(page).toHaveURL("/");
  await expect(directory(page)).toBeVisible();
});

test("Sourcegraph rotates within Minna and releases the street camera on exit", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/sourcegraph/?view=3d&detail=1");
  await expect(page.getByRole("region", { name: "3D building viewer" }))
    .toContainText("142 Minna St · Floor 2");
  const zoom = () => page.evaluate(() => window.cityMap?.getZoom());
  await expect.poll(zoom).toBeGreaterThan(21);
  await page.getByRole("button", { name: /Turn the view/ }).click();
  await expect(page).toHaveURL(/bearing=-120$/);
  await expect.poll(() => page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(-120);
  await page.getByRole("region", { name: "3D building viewer" })
    .getByRole("button", { name: /^Close/ }).click();
  await expect.poll(() => page.evaluate(() => window.cityMap.getMaxZoom())).toBe(20);
  await expect.poll(zoom).toBeLessThan(20);
});

test("Market Street links frame the Notion entrance and Figma's tenth floor", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const viewer = page.getByRole("region", { name: "3D building viewer" });
  const frame = () => page.waitForFunction(() =>
    window.cityMap?.loaded() && !window.cityMap.isMoving(),
  );
  await page.setViewportSize({ width: 940, height: 667 });
  await page.goto("/notion/?view=3d&detail=1");
  await expect(viewer).toContainText("685 Market St");
  await frame();
  expect(await page.evaluate(() => window.cityMap.getBearing())).toBeCloseTo(116);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/figma/?view=3d&detail=1");
  await expect(viewer).toContainText("760 Market St · Floor 10");
  await frame();
  expect(await page.evaluate(() => window.cityMap.getCenterElevation())).toBeGreaterThan(35);
  await page.getByRole("button", { name: /Turn the view/ }).click();
  await expect(page).toHaveURL(/bearing=-51$/);
  await viewer.getByRole("button", { name: /^Close/ }).click();
  await expect(page).not.toHaveURL(/view=3d/);
});

test("a shared tower view restores the lit floor and exports a postcard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/b/535-mission-st/?view=3d");
  const viewer = page.getByRole("region", { name: "3D building viewer" });
  const tenant = viewer.getByRole("button", { name: /PlanetScale/ });
  await tenant.click();
  await expect(page).toHaveURL(/tenant=planetscale/);
  // Close-ups have no button of their own any more, but shared links keep them.
  await page.goto(page.url() + "&detail=1");
  await page.getByRole("button", { name: /Turn the view/ }).click();
  const bearing = new URL(page.url()).searchParams.get("bearing");
  expect(bearing).toBeTruthy();
  await page.reload();
  await expect(tenant).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => window.cityMap.getCenterElevation()))
    .toBeGreaterThan(40);
  await expect(page.getByRole("heading", { name: "PlanetScale" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.cityMap.getBearing()))
    .toBeCloseTo(Number(bearing));
  await page.waitForFunction(() => window.cityMap.loaded());
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download postcard" }).click();
  const postcard = await download;
  expect(postcard.suggestedFilename()).toBe("BayMap - PlanetScale.png");
  expect(await postcard.failure()).toBeNull();
  await tenant.click();
  await expect(page).not.toHaveURL(/tenant=/);
});

test("a full-screen link never opens on the plain page first", async ({ page }) => {
  // Hold the scripts back: what is painted now is what a slow phone shows.
  let wake = () => {};
  const held = new Promise<void>((resolve) => (wake = resolve));
  await page.route("**/*.js*", async (route) => {
    await held;
    await route.continue();
  });
  for (const path of ["/?landmark=salesforce-tower", "/figma/?view=3d"]) {
    await page.goto(path, { waitUntil: "commit" });
    await expect(page.locator(".map-credit")).toBeVisible();
    await expect(page.locator(".top-dock-wrap")).toBeHidden();
    await expect(page.locator(".stack-anchor")).toBeHidden();
  }
  wake();
  await expect(page.locator("main")).toHaveAttribute("data-office");
  // The mark is lifted, so closing the view brings the panel back.
  const viewer = page.getByRole("region", { name: "3D building viewer" });
  await viewer.getByRole("button", { name: /^Close/ }).click();
  await expect(page.locator(".stack-anchor")).toBeVisible();
});

test("the directory keeps its size as the list arrives", async ({ page }) => {
  let wake = () => {};
  const held = new Promise<void>((resolve) => (wake = resolve));
  await page.route("**/*.js*", async (route) => {
    await held;
    await route.continue();
  });
  await page.emulateMedia({ reducedMotion: "reduce" }); // no slide-in to measure
  await page.setViewportSize({ width: 1200, height: 760 });
  await page.goto("/", { waitUntil: "commit" });
  const panel = page.getByRole("complementary", { name: "Organization directory" });
  await expect(panel).toContainText("Loading offices…");
  const waiting = await panel.boundingBox();
  wake();
  await expect(panel.locator(".row").first()).toBeVisible();
  expect(await panel.boundingBox()).toEqual(waiting);
});

test("a phone shows the whole building, large, between the header and the sheet", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/b/303-2nd-st/", "/doordash/"]) {
    await page.goto(path);
    await page.waitForFunction(() => window.cityMap?.loaded() && !window.cityMap.isMoving());
    // Where the ground plan of 303 Second Street lies on the screen.
    const plan = await page.evaluate(async () => {
      const { features } = await (await fetch("/data/sf/buildings.geojson")).json();
      const site = features.find((f: { properties: { id: string } }) => f.properties.id === "b-303-2nd-st");
      const points: { x: number; y: number }[] = site.geometry.coordinates[0].map(
        (p: [number, number]) => window.cityMap.project(p),
      );
      const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
      return { top: Math.min(...ys), bottom: Math.max(...ys), width: Math.max(...xs) - Math.min(...xs) };
    });
    const header = (await page.locator(".top-dock").boundingBox())!;
    const sheet = (await directory(page).boundingBox())!;
    expect(plan.top).toBeGreaterThan(header.y + header.height);
    expect(plan.bottom).toBeLessThan(sheet.y);
    expect(plan.width).toBeGreaterThan(190);
  }
});
