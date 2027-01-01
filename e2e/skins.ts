import { chooseLayout } from "./wheelBar.ts";
import { readdirSync, readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { addIdea } from "../src/model/ideas.ts";
import { IDEA_TYPE_IDS } from "../src/model/tagTypes.ts";
import { putStamp } from "../src/model/stamps.ts";
import { withSix } from "../src/testing/sixStamps.ts";
import type { Story } from "../src/model/story.ts";
import { linkTag } from "../src/model/tagLinks.ts";
import { addTag } from "../src/model/tags.ts";
import { done } from "../src/testing/done.ts";
import { hsl } from "../src/theme/colors.ts";
import { button } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { example } from "./scenes.ts";

const FOLDER = "src/theme/skins";

/** The names of all skins, in the order of the list. */
export const SKIN_NAMES: readonly string[] = readdirSync(FOLDER)
  .map((file) => /--skin-name: *"([^"]+)"/.exec(readFileSync(`${FOLDER}/${file}`, "utf8"))?.[1])
  .filter((name) => name !== undefined)
  .toSorted((a, b) => Number(b === "Paper") - Number(a === "Paper") || a.localeCompare(b, "en"));

export const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name });

export const settings = (page: Page) => page.getByRole("dialog", { name: "System settings" });

export async function choose(page: Page, skin: string) {
  await chooseInMenu(page, "System settings");
  await page.getByRole("radio", { name: skin, exact: true }).check();
  await page.keyboard.press("Escape");
  await expect(settings(page)).toHaveCount(0);
}

/** A story in which everything has a colour. */
export function colorful(): Story {
  let story = example();
  for (const [name, color] of [
    ["Kindness", "#d6e4f7"],
    ["Fear", "#000080"],
    ["Hope", "#ba7517"],
  ] as const) {
    const added = addTag(story, name);
    if (!added.ok) continue;
    story = added.story;
    const { id } = added.thing;
    story = { ...story, tags: story.tags.map((tag) => (tag.id === id ? { ...tag, color } : tag)) };
    for (const scene of ["sash", "srose"]) {
      const linked = linkTag(story, scene, id);
      if (linked.ok) story = linked.story;
    }
  }
  for (const [text, type] of [
    ["Moth", "location"],
    ["Lamp", "event"],
    ["Ella", "character"],
  ] as const) {
    const added = addIdea(story, text, type);
    if (added.ok) story = added.story;
  }
  // And one of each other type, whose colours each skin makes its own.
  IDEA_TYPE_IDS.filter((type) => !["location", "event", "character"].includes(type)).forEach(
    (type, i) => {
      const spot = { x: 20 + (i % 4) * 150, y: 110 + Math.floor(i / 4) * 100 };
      const added = addIdea(story, `A ${type}`, type, spot);
      if (added.ok) story = added.story;
    },
  );
  const words = `<p><span style="color:#6a1b9a">Dark</span> words and <span style="background-color:${hsl(42, 92, 83)}">bright ones</span>, <span style="color:${hsl(0, 68, 28)};background-color:${hsl(195, 92, 90)}">or both</span>.</p>`;
  const star = done(putStamp(withSix(story), ["sash"], "star")).story;
  story = done(putStamp(star, ["sash"], "words", "Late")).story;
  return {
    ...story,
    scenes: story.scenes.map((scene, i) => ({
      ...scene,
      color: i === 1 ? hsl(325, 72, 77) : null,
      ...(scene.id === "sash" && {
        text: words,
        precis: words.replaceAll(/;?background-color:#\w+/g, ""),
      }),
    })),
    chapters: story.chapters.map((chapter, i) => ({
      ...chapter,
      color: i === 1 ? hsl(215, 72, 93) : null,
    })),
    ideas: story.ideas.map((idea, i) => ({ ...idea, color: i === 1 ? hsl(120, 72, 89) : null })),
  };
}

/** Every view, in each of its layouts. */
const SCREENS: readonly (readonly [string, (page: Page) => Promise<void>])[] = [
  ["Overview", (page) => view(page, "Scenes").click()],
  ["Detail", (page) => button(page, "Detail").click()],
  ["List", (page) => button(page, "List").click()],
  ["Wheel", (page) => view(page, "Wheel").click()],
  ["By chapter", (page) => chooseLayout(page, "By chapter")],
  ["Ideas", (page) => view(page, "Ideas").click()],
  ["Threads", (page) => view(page, "Threads").click()],
  ["Encounters", (page) => view(page, "Encounters").click()],
  ["Intensity", (page) => view(page, "Intensity").click()],
  ["Text", (page) => view(page, "Text").click()],
  ["Tags", (page) => view(page, "Tags").click()],
];

/** Opens one of them after another, and does something with each. */
export async function throughScreens(
  page: Page,
  look: (name: string) => Promise<void>,
): Promise<void> {
  for (const [name, open] of SCREENS) {
    await view(page, "Scenes").click();
    if (name === "Overview") await button(page, "Overview").click();
    if (name === "List") await button(page, "Detail").click();
    if (name === "By chapter") await view(page, "Wheel").click();
    if (name === "Wheel") {
      await open(page);
      await chooseLayout(page, "Book");
    }
    await open(page);
    await look(name);
  }
}
