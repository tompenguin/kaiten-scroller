import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "test",
  fullyParallel: true,
  use: { baseURL: "http://localhost:5179" },
  projects: [
    { name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] },
  ],
  webServer: [
    {
      command: "pnpm exec vite --port 5179 --strictPort",
      url: "http://localhost:5179/test/",
    },
    {
      command:
        "pnpm exec astro build --root examples/astro && pnpm exec vite preview --outDir examples/astro/dist --port 5180 --strictPort",
      url: "http://localhost:5180/",
    },
  ],
});
