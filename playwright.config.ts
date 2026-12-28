import { createServer } from "node:net";
import { defineConfig, devices } from "@playwright/test";

/** A port that nothing uses, so that several worktrees can run their browser tests at once. */
function freePort(): Promise<string> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, () => {
      const address = server.address();
      server.close(() => {
        if (address === null || typeof address === "string") reject(new Error("No port found"));
        else resolve(String(address.port));
      });
    });
  });
}

// Each test worker reads this file again, and must get the port that the first reading chose.
process.env.PLOTTY_TEST_PORT ??= await freePort();
const address = `http://localhost:${process.env.PLOTTY_TEST_PORT}/plotty2/`;

export default defineConfig({
  testDir: "e2e",
  outputDir: "node_modules/.tmp/playwright",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: address,
    actionTimeout: 4000,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Tests the production build, so build first.
  webServer: {
    command: `npx vp preview --port ${process.env.PLOTTY_TEST_PORT} --strictPort`,
    url: address,
    reuseExistingServer: false,
  },
});
