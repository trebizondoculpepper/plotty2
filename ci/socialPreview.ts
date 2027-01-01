import type { Page } from "@playwright/test";
import { boxOf, SCENE, view, wheel, withExample } from "./exampleApp.ts";

/**
 * Makes the picture that a shared link to Plotty shows, from the built app and the bundled Julius
 * Caesar.
 *
 *     npm run social-preview
 *
 * Run it when the Wheel, Scenes, Threads or the skin Typewriter look different, and look at the
 * picture. It uses the fonts of the computer that it runs on.
 */

const PICTURE = "public/social-preview.png";
const SIZE = { width: 1200, height: 630 };

/** Two acts and a half, of the width that they have in Scenes. */
const WIDTH_OF_SCENES = 730;

const asSource = (picture: Buffer) => `data:image/png;base64,${picture.toString("base64")}`;

/** The tops of the act with the scene and of its neighbours, as far as the scene. */
async function scenes(page: Page): Promise<Buffer> {
  await view(page, "Scenes");
  const scene = page.getByRole("row", { name: SCENE, exact: true });
  const columns = page.locator("[data-column]");
  const before = columns.filter({ hasText: "Act II (" });
  const [first, last] = [await boxOf(before), await boxOf(scene)];
  const height = last.y + last.height + 10 - first.y;
  return page.screenshot({ clip: { ...first, width: WIDTH_OF_SCENES, height } });
}

/** What Antony goes through, without the empty end of the lines. */
async function thread(page: Page): Promise<Buffer> {
  await view(page, "Threads");
  const lane = page.getByRole("region", { name: "Mark Antony", exact: true });
  await lane.scrollIntoViewIfNeeded();
  const around = await boxOf(lane);
  const ends = await lane
    .locator("[data-scene]")
    .evaluateAll((dots) => dots.map((dot) => dot.getBoundingClientRect().right));
  return page.screenshot({ clip: { ...around, width: Math.max(...ends) + 14 - around.x } });
}

const words = `
  <h1>Plotty</h1>
  <p>A visual story planner for writers</p>`;

/** Puts the pictures and the words on one page. */
const layout = (pictures: { wheel: Buffer; scenes: Buffer; thread: Buffer }) => `<!doctype html>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { ${Object.entries(SIZE)
    .map(([side, size]) => `${side}: ${size}px;`)
    .join(" ")}
    position: relative; overflow: hidden; background: #b4cfc4; color: #2b2d2c;
    font-family: "Courier Prime", "American Typewriter", "Courier New", monospace; }
  img { position: absolute; display: block; }
  .wheel { left: 18px; top: 18px; width: 594px; height: 594px; border-radius: 50%; }
  .scenes { left: 648px; top: 230px; width: 530px; border-radius: 8px; }
  .thread { left: 648px; bottom: 18px; width: 530px; border-radius: 8px; }
  h1 { position: absolute; left: 648px; top: 22px; font-size: 104px; line-height: 1; }
  p { position: absolute; left: 650px; top: 142px; font-size: 27px; line-height: 1.2; white-space: nowrap; }
</style>
<body>${words}
  <img class="wheel" src="${asSource(pictures.wheel)}" />
  <img class="scenes" src="${asSource(pictures.scenes)}" />
  <img class="thread" src="${asSource(pictures.thread)}" />
</body>`;

await withExample({ width: 1400, height: 1400 }, async (page, browser) => {
  const pictures = {
    wheel: await wheel(page),
    scenes: await scenes(page),
    thread: await thread(page),
  };
  const sheet = await browser.newPage({ viewport: SIZE });
  await sheet.setContent(layout(pictures));
  await sheet.screenshot({ path: PICTURE });
  console.log(`${PICTURE} is made. Look at it before it is published.`);
});
