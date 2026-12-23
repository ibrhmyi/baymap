import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 150000,
  expect: { timeout: 25000 },
  webServer: {
    command: "npm run start -- -p 3147",
    url: "http://localhost:3147",
    timeout: 45000,
  },
  use: {
    baseURL: "http://localhost:3147",
    browserName: "chromium",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    launchOptions: {
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    },
  },
});
