import { chromium, type Browser, type Locator, type Page } from "@playwright/test";
import { preview } from "vite-plus";
import { CHAPTERS } from "../src/features/wheel/geometry.ts";
import { WELCOME } from "../src/state/tours.ts";
import { TOURS } from "../src/tours/tours.ts";

/** The scene that the pictures of Plotty are about. */
export const SCENE = "Two speeches";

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

export const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name, exact: true }).click();

export async function boxOf(thing: Locator) {
  const box = await thing.boundingBox();
  if (!box) throw new Error("Something that belongs in the picture isn’t on the page.");
  return box;
}

/** As far as the ring of the chapters, without the empty tracks around it. */
const RIM = CHAPTERS.outer + 2;

/** The wheel, as a square with its rim at the edges. */
export async function wheel(page: Page): Promise<Buffer> {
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

/**
 * Opens the bundled Julius Caesar in the built app, in the skin Typewriter, for taking pictures.
 * Nothing else is in the browser that this starts, so no story of anyone can be in a picture, and
 * what is changed there is gone afterwards.
 */
export async function withExample(
  viewport: { readonly width: number; readonly height: number },
  take: (page: Page, browser: Browser) => Promise<void>,
): Promise<void> {
  const server = await preview({ preview: { port: 0 } });
  const address = server.resolvedUrls?.local[0];
  if (address === undefined) throw new Error("The built app has no address.");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 2, reducedMotion: "reduce" });
    await openExample(page, address);
    await take(page, browser);
  } finally {
    await browser.close();
    await server.close();
  }
}
