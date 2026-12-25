import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/cms",
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: process.env.TEST_BASE_URL || "http://127.0.0.1:3318",
    channel: process.env.TEST_BROWSER_CHANNEL || "chromium",
  },
});
