import { expect, type Locator, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { closeAutosaveNews, openBlank } from "./open.ts";

/** Drops something on a part of something else, given as shares of its width and height. */
export async function drag(page: Page, from: Locator, onto: Locator, across = 0.5, down = 0.5) {
  await onto.scrollIntoViewIfNeeded();
  // A heading that stays in sight can cover what is at the top.
  await from.evaluate((element) => element.scrollIntoView({ block: "center", inline: "nearest" }));
  const [start, end] = [await from.boundingBox(), await onto.boundingBox()];
  if (!start || !end) throw new Error("Not on the page");
  const [x, y] = [end.x + end.width * across, end.y + end.height * down];
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2 + 10, start.y + start.height / 2 + 10);
  await page.mouse.move((start.x + x) / 2, (start.y + y) / 2);
  await page.mouse.move(x, y, { steps: 3 });
  await page.mouse.up();
}

/** Arrival has Ash and Snow, Storm has Rose, Home is empty, and Fog and Mist are unplaced. */
export function example(...more: string[]): Story {
  const blank = newStory("Cinder");
  const rest = {
    prompt: "",
    precis: "",
    text: "",
    notes: "",
    tags: [],
    color: null,
    stamps: [],
    importance: 2 as const,
    target: null,
  };
  const scene = (name: string, chapter: string | null): Scene => ({
    ...rest,
    id: `s${name.toLowerCase()}`,
    chapter,
    title: name,
  });
  return {
    ...blank,
    chapters: ["Arrival", "Storm", "Home", ...more].map((name) => ({
      id: `c${name.toLowerCase()}`,
      color: null,
      title: name,
      notes: "",
    })),
    scenes: [
      scene("Ash", "carrival"),
      scene("Snow", "carrival"),
      scene("Rose", "cstorm"),
      scene("Fog", null),
      scene("Mist", null),
    ],
  };
}

/** Opens a story from a file, in Scenes. */
export async function openScenes(page: Page, story = example()) {
  await openBlank(page);
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Load story", exact: true }).click();
  const buffer = Buffer.from(writeStory(story));
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
  await expect(page).toHaveTitle("Cinder — Plotty");
  await closeAutosaveNews(page);
  await page.getByRole("tab", { name: "Scenes" }).click();
}
