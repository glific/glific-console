import { defineConfig, devices } from "@playwright/test";

// The explorer runs on mock data, so it needs no backend and no certificate: plain http on loopback, where the
// mock service worker is still allowed.
const PORT = Number(process.env.EXPLORE_PORT ?? 3210);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "e2e/explore",
  fullyParallel: true,
  forbidOnly: isCI,
  reporter: [
    isCI ? ["github"] : ["list"],
    ["html", { open: "never", outputFolder: "explore-report" }],
    ["./e2e/explore/summary-reporter.ts"],
  ],
  timeout: 10 * 60_000,
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    env: { VITE_ENABLE_MOCKS: "true", BROWSER: "none" },
    url: BASE_URL,
    reuseExistingServer: !isCI,
    timeout: 60_000,
  },
});
