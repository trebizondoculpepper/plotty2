import { filterChapters, filters } from "./filters.ts";
import { chooseForChapter, openChapterMenu } from "./chapterMenu.ts";
import {
  chapterBox,
  chapterChooser,
  chapterList,
  chooseActs,
  closeChapterList,
} from "./chapterBar.ts";
import type { Idea } from "../src/model/story.ts";
import { chooseLayout } from "./wheelBar.ts";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { openAllNotes, search, searchIn } from "./search.ts";
import { chooseKind } from "../src/model/storyKind.ts";
import { expectAccessible } from "./accessible.ts";
import { expectSaid, tabTo } from "./byName.ts";
import { chooseInMenu, closeAutosaveNews, openBlank } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const kind = (page: Page, name: "Novel" | "Play") =>
  page.getByRole("group", { name: "Kind of story" }).getByRole("radio", { name });

/** Every text and name on the page that has the word of a novel. */
const forgotten = (page: Page) =>
  page.evaluate(() => {
    const names = ["aria-label", "aria-description", "title", "placeholder", "alt"];
    const words = [...document.querySelectorAll("body, body *")].flatMap((element) => [
      ...names.map((name) => element.getAttribute(name) ?? ""),
      ...[...element.childNodes]
        .filter(({ nodeType }) => nodeType === Node.TEXT_NODE)
        .map(({ textContent }) => textContent ?? ""),
    ]);
    return words.filter((each) => /chapter|\bCH \d/i.test(each));
  });

const play = () => {
  const story = example();
  const shoe = {
    id: "tshoe",
    type: "thing" as const,
    name: "Shoe",
    color: "#1565c0" as const,
    icon: "",
  };
  return chooseKind(
    {
      ...story,
      tags: [{ ...shoe, description: "", otherNames: [], notes: "" }],
      scenes: story.scenes.map((scene) => ({
        ...scene,
        precis: "<p>It happens.</p>",
        tags: scene.title === "Snow" ? [] : [{ tag: "tshoe", intensity: 1, role: "" }],
      })),
    },
    "play",
  );
};

for (const width of [1280, 320]) {
  test(`${width} pixels wide, the keyboard makes a story a play, which is saved and undone`, async ({
    page,
  }) => {
    await page.clock.install();
    await page.setViewportSize({ width, height: 900 });
    await openBlank(page);
    await expect(chapterChooser(page, "Chapters")).toBeVisible();

    await view(page, "Wheel").focus();
    await page.keyboard.press("Home");
    await tabTo(page, kind(page, "Novel"));
    await expect(kind(page, "Novel")).toBeChecked();
    await page.keyboard.press("ArrowDown");
    await expect(kind(page, "Play")).toBeChecked();
    await expectAccessible(page);
    await expect(kind(page, "Play")).toBeFocused();
    await expect(chapterChooser(page, "Acts")).toBeVisible();
    await expect(button(page, "Add an act")).toBeVisible();
    // The first copy of the story brings the notice.
    await closeAutosaveNews(page);
    const across = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await across()).toBeLessThanOrEqual(width);

    const download = page.waitForEvent("download");
    await chooseInMenu(page, "Download story");
    const file = await readFile(await (await download).path(), "utf8");
    expect(file).toContain('kind: "play"');

    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await expect(chapterChooser(page, "Chapters")).toBeVisible();
    await expectSaid(page, "The settings of the story changed.");
    await chooseInMenu(page, "Redo");
    await expect(chapterChooser(page, "Acts")).toBeVisible();

    // The copy in this browser is a play too.
    await page.reload();
    await expect(chapterChooser(page, "Acts")).toBeVisible();
    await expect(kind(page, "Play")).toBeChecked();
  });
}

test("a story from a file changes only its words, and keeps the author’s titles", async ({
  page,
}) => {
  await openScenes(page);
  await view(page, "Setup").click();
  await expect(kind(page, "Novel")).toBeChecked();
  await kind(page, "Play").check();
  await view(page, "Scenes").click();
  await chapterChooser(page, "Acts").click();
  await expect(chapterList(page, "Acts").locator("label")).toHaveText([
    "All acts",
    "Arrival",
    "Storm",
    "Home",
  ]);
  await closeChapterList(page, "Acts");
  await expect(page.getByRole("region", { name: "Arrival (2)" }).getByRole("row")).toHaveCount(2);
  await view(page, "Setup").click();
  await expect(kind(page, "Play")).toBeChecked();
});

test("a single act has no heading in Text until the author names it", async ({ page }) => {
  const { chapters, ...rest } = play();
  const scenes = rest.scenes.map((scene) => ({ ...scene, chapter: "cone" }));
  const one = { ...chapters[0], id: "cone", title: "Act 1" };
  await openScenes(page, { ...rest, scenes, chapters: [one] });
  await view(page, "Text").click();
  const book = page.getByRole("article", { name: "The story" });
  await expect(book.getByRole("region", { name: "Act 1" })).toContainText("It happens.");
  await expect(book.getByRole("heading", { name: "Act 1" })).toHaveCount(0);
  await view(page, "Scenes").click();
  await chooseForChapter(page, "Act 1", "Act Inspector");
  // Its title says no more than its place.
  await expect(
    page.getByRole("region", { name: "Act Inspector: Act 1", exact: true }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Title", exact: true }).fill("Arrival");
  await page.keyboard.press("Enter");
  await view(page, "Text").click();
  await expect(book.getByRole("heading", { level: 2 })).toHaveText("Arrival");
});

test("no view, window or message of a play says chapter", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  const story = play();
  const note: Idea = {
    ...{ id: "note", text: "Why?", type: "event", x: 0, y: 0, where: "board", reason: "" },
    ...{ color: null, drawing: "", tags: [], became: [], belongsTo: [] },
    passages: [{ id: "note", scene: story.scenes[0].id, words: "It" }],
  };
  await openScenes(page, { ...story, ideas: [...story.ideas, note] });
  const check = async (where: string) => expect(await forgotten(page), where).toEqual([]);

  await check("Overview");
  await expect(button(page, "2. Storm: go to this act")).toBeVisible();
  await button(page, "Detail").click();
  for (const form of ["Cards", "List"]) {
    await button(page, form).click();
    await check(form);
  }
  for (const name of ["Wheel", "Tags", "Threads", "Encounters", "Intensity", "Ideas", "Text"]) {
    await view(page, name).click();
    await check(name);
    // It isn't about acts, and has no bar for them.
    if (name === "Tags") continue;
    if (name === "Intensity") {
      // They are among the filters there.
      await filterChapters(page, "Acts", "Home");
      await check(`${name}, with the empty act chosen`);
      await filters(page).click();
      await check(`${name}, with the open filters`);
      await page.keyboard.press("Escape");
      await filterChapters(page, "Acts");
      continue;
    }
    await chapterChooser(page, "Acts").click();
    await chapterBox(page, "Home", "Acts").check();
    await check(`${name}, with the open list of acts`);
    await closeChapterList(page, "Acts");
    await check(`${name}, with the empty act chosen`);
    await chooseActs(page);
  }
  await view(page, "Wheel").click();
  await chooseLayout(page, "By act");
  await check("By act");

  await button(page, "Jotter").click();
  await page
    .getByRole("region", { name: "Jotter", exact: true })
    .getByText("Act")
    .click({ force: true });
  await check("Jotter");
  await search(page).fill("o");
  await expect(searchIn(page, "Acts")).toBeVisible();
  await check("Search");
  await openAllNotes(page);
  await check("All notes");
  await page.keyboard.press("Escape");

  await view(page, "Scenes").click();
  await chooseActs(page, "Storm");
  await openChapterMenu(page, "Storm");
  await check("The menu of an act");
  await page.keyboard.press("Escape");
  await button(page, "Colour of Storm").click();
  await check("The colours of an act");
  await page.keyboard.press("Escape");
  await chooseForChapter(page, "Storm", "Delete…");
  await expect(button(page, "Delete act")).toBeVisible();
  await check("Delete an act");
  await expectAccessible(page);
  await button(page, "Cancel").click();
  await button(page, "Add an act").click();
  await check("The field for a new act");
  await page.keyboard.press("Escape");
});

test("the editor of a scene names the act", async ({ page }) => {
  await openScenes(page, play());
  await page.getByRole("row", { name: "Rose", exact: true }).press("Enter");
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  await expect(editor).toContainText("Act 2, Scene 1 — Rose");
  await editor.getByRole("combobox", { name: "Act", exact: true }).selectOption({ index: 1 });
  await expect(editor).toContainText("Act 1, Scene 3 — Rose");
  expect(await forgotten(page)).toEqual([]);
});
