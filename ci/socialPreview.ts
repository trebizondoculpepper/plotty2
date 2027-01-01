import { preview } from "vite-plus";
import { chromium, type Locator, type Page } from "@playwright/test";
import { WELCOME } from "../src/state/tours.ts";
import { CHAPTERS } from "../src/features/wheel/geometry.ts";
import { TOURS } from "../src/tours/tours.ts";

/**
 * Makes the picture that a shared link to Plotty shows, from the built app and the bundled Julius
 * Caesar. Nothing else is in the browser that it starts, so no story of anyone can be in the picture.
 *
 *     npm run social-preview
 *
 * Run it when the Wheel, Scenes, Threads or the skin Typewriter look different, and look at the
 * picture. It uses the fonts of the computer that it runs on.
 */

const PICTURE = "public/social-preview.png";
const SIZE = { width: 1200, height: 630 };
const SCENE = "Two speeches";

/** Two acts and a half, of the width that they have in Scenes. */
const WIDTH_OF_SCENES = 730;

/** As far as the ring of the chapters, without the empty tracks around it. */
const RIM = CHAPTERS.outer + 2;

async function openExample(page: Page, address: string) {
  const had = [WELCOME, ...TOURS.flatMap(({ messages }) => messages.map(({ id }) => id))];
  await page.addInitScript((seen) => {
    localStorage.setItem("plotty.device.tips-closed", seen);
    localStorage.setItem("plotty.device.skin", "typewriter");
  }, JSON.stringify(had));
  await page.goto(address);
  const start = page.getByRole("dialog", { name: "New story" });
  await start.getByRole("radio", { name: "Julius Caesar", exact: true }).check();
  await start.getByRole("button", { name: "Create story", exact: true }).click();
}

const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name, exact: true }).click();

async function boxOf(thing: Locator) {
  const box = await thing.boundingBox();
  if (!box) throw new Error("Something that belongs in the picture isn’t on the page.");
  return box;
}

const asSource = (picture: Buffer) => `data:image/png;base64,${picture.toString("base64")}`;

/** The wheel, as a square with its rim at the edges. */
async function wheel(page: Page): Promise<Buffer> {
  await view(page, "Wheel");
  await page.getByRole("option", { name: SCENE }).click();
  // Nothing of it may be under the pointer, and no button that comes with the focus may show.
  await page.mouse.move(0, 0);
  const drawing = page.locator("svg", { has: page.getByRole("option", { name: SCENE }) });
  const clip = await drawing.evaluate((svg: SVGSVGElement, rim) => {
    const matrix = svg.getScreenCTM();
    if (!matrix) throw new Error("The wheel isn’t drawn.");
    const radius = rim * matrix.a;
    return { x: matrix.e - radius, y: matrix.f - radius, width: 2 * radius, height: 2 * radius };
  }, RIM);
  return page.screenshot({ clip });
}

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

const server = await preview({ preview: { port: 0 } });
const address = server.resolvedUrls?.local[0];
if (address === undefined) throw new Error("The built app has no address.");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1400, height: 1400 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  await openExample(page, address);
  const pictures = {
    wheel: await wheel(page),
    scenes: await scenes(page),
    thread: await thread(page),
  };
  const sheet = await browser.newPage({ viewport: SIZE });
  await sheet.setContent(layout(pictures));
  await sheet.screenshot({ path: PICTURE });
  console.log(`${PICTURE} is made. Look at it before it is published.`);
} finally {
  await browser.close();
  await server.close();
}
