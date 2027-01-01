import { mkdirSync, writeFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { boxOf, SCENE, view, wheel, withExample } from "./exampleApp.ts";

/**
 * Makes the pictures of the slides that Welcome shows, from the built app and the bundled Julius
 * Caesar.
 *
 *     npm run welcome-slides
 *
 * Run it when the Wheel, Scenes, Threads, Text or the skin Typewriter look different, look at the
 * pictures, and compare them with their words in `src/frame/slides.ts`. It uses the fonts of the
 * computer that it runs on.
 */

const FOLDER = "src/frame/slides";

/** The parts of the page that belong in a picture, which all have the same form. */
const SIZE = { width: 870, height: 580 };

/** What shows beside them at the left. */
const MARGIN = 12;

const NOTE = {
  on: "Antony gives them the body, the wounds and the will",
  text: "What changed the crowd’s mind?",
};

/** What begins at the left edge of this, and at its top or with as much above it as below. */
async function from(page: Page, thing: Locator, isFromTop = false): Promise<Buffer> {
  await thing.evaluate((element) => element.scrollIntoView({ block: "center", inline: "center" }));
  // No button that comes with the pointer may show.
  await page.mouse.move(0, 0);
  const box = await boxOf(thing);
  const y = isFromTop ? box.y - MARGIN : box.y + box.height / 2 - SIZE.height / 2;
  return page.screenshot({ clip: { ...SIZE, x: box.x - MARGIN, y } });
}

/** The act with the scene, and its neighbours. */
async function scenes(page: Page): Promise<Buffer> {
  await view(page, "Scenes");
  const scene = page.getByRole("row", { name: SCENE, exact: true });
  await scene.evaluate((element) => element.scrollIntoView({ inline: "center" }));
  return from(page, page.locator("[data-column]").filter({ hasText: "Act II (" }), true);
}

async function threads(page: Page): Promise<Buffer> {
  await view(page, "Threads");
  return from(page, page.getByRole("region", { name: "Mark Antony", exact: true }));
}

/** With a note that only this copy of the example has. */
async function text(page: Page): Promise<Buffer> {
  await view(page, "Text");
  const precis = page.getByRole("textbox", { name: `Précis of ${SCENE}`, exact: true });
  await precis.click();
  await precis.evaluate((element, words) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const at = node.textContent?.indexOf(words) ?? -1;
      if (at >= 0) getSelection()?.setBaseAndExtent(node, at, node, at + words.length);
    }
  }, NOTE.on);
  await page.getByRole("button", { name: "+ Add note", exact: true }).click();
  await page.keyboard.type(NOTE.text);
  await page.keyboard.press("Escape");
  return from(page, precis);
}

await withExample({ width: 1400, height: 1400 }, async (page) => {
  const size = page.viewportSize();
  // The whole wheel needs fewer points than the others.
  await page.setViewportSize({ width: 900, height: 1400 });
  const first = await wheel(page);
  if (size) await page.setViewportSize(size);
  mkdirSync(FOLDER, { recursive: true });
  writeFileSync(`${FOLDER}/wheel.png`, first);
  for (const [name, take] of Object.entries({ scenes, threads, text }))
    writeFileSync(`${FOLDER}/${name}.png`, await take(page));
  console.log(`The slides in ${FOLDER} are made. Look at them before they are published.`);
});
