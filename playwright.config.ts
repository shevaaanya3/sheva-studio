import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  use: {
    baseURL: process.env.TEST_BASE_URL || "http://127.0.0.1:3317",
    channel: process.env.TEST_BROWSER_CHANNEL || "chromium",
  },
  workers: 1,
});
