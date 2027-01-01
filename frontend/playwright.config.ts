import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: { baseURL: "http://127.0.0.1:5174", headless: true, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5174 --strictPort --mode test",
    url: "http://127.0.0.1:5174",
    reuseExistingServer: false,
    env: {
      VITE_AMPLIFY_BACKEND_URL: "https://ridesync-test.backend.amplify.app",
      VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY: "test-publishable-key",
    },
  },
});
