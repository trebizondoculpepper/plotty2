import { createServer } from "node:net";
import { defineConfig, devices } from "@playwright/test";
import { WELCOME } from "./src/state/tours.ts";
import { TOURS } from "./src/tours/tours.ts";

/** A port that nothing uses, which is held until it is let go. */
function holdPort(): Promise<{ readonly port: string; readonly letGo: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, () => {
      const address = server.address();
      if (address === null || typeof address === "string") {
        reject(new Error("No port found"));
        return;
      }
      const letGo = () => new Promise<void>((done) => server.close(() => done()));
      resolve({ port: String(address.port), letGo });
    });
  });
}

// Several worktrees can run their browser tests at once. Both ports are held until both are known,
// since the system can give the same one again. Each test worker reads this file again, and must get
// the ports that the first reading chose.
const held = await Promise.all([holdPort(), holdPort()]);
await Promise.all(held.map(({ letGo }) => letGo()));
process.env.PLOTTY_TEST_PORT ??= held[0].port;
process.env.PLOTTY_TRIAL_PORT ??= held[1].port;
const { PLOTTY_TEST_PORT, PLOTTY_TRIAL_PORT } = process.env;
const address = (port: string) => `http://localhost:${port}/`;
/** `PLOTTY_SKIN=neon` runs every test in another skin. */
const { PLOTTY_SKIN } = process.env;
/** The author has had the welcome and every message of the guided tours, which would lie over what a test looks at. */
// From the list itself, so that a new message never lies over what another test looks at.
const messagesHad = [WELCOME, ...TOURS.flatMap(({ messages }) => messages.map(({ id }) => id))];
const storageState = {
  cookies: [],
  origins: [PLOTTY_TEST_PORT, PLOTTY_TRIAL_PORT].map((port) => ({
    origin: `http://localhost:${port}`,
    localStorage: [
      { name: "plotty.device.tips-closed", value: JSON.stringify(messagesHad) },
      ...(PLOTTY_SKIN ? [{ name: "plotty.device.skin", value: PLOTTY_SKIN }] : []),
    ],
  })),
};
const trialFolder = "node_modules/.tmp/trial";

export default defineConfig({
  testDir: "e2e",
  outputDir: "node_modules/.tmp/playwright",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    actionTimeout: 4000,
    trace: "retain-on-failure",
    storageState,
  },
  projects: [
    { name: "page", testIgnore: "trial/**", use: { baseURL: address(PLOTTY_TEST_PORT) } },
    { name: "trial", testMatch: "trial/**", use: { baseURL: address(PLOTTY_TRIAL_PORT) } },
  ],
  webServer: [
    // The production build, so build first.
    {
      command: `npx vp preview --port ${PLOTTY_TEST_PORT} --strictPort`,
      url: address(PLOTTY_TEST_PORT),
      reuseExistingServer: false,
    },
    // The same app with the trial views, which production leaves out. Two previews of one
    // project are meant here, as each serves a folder of its own.
    {
      command: `npx vp build --mode trial --outDir ${trialFolder} && npx vp preview --outDir ${trialFolder} --port ${PLOTTY_TRIAL_PORT} --strictPort --bypass-lock`,
      url: address(PLOTTY_TRIAL_PORT),
      reuseExistingServer: false,
    },
  ],
});
