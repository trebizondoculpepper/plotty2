import { chapterChooser, chooseChapters } from "./chapterBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { openAllNotes, search as storySearch, searchIn, searching } from "./search.ts";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const list = (page: Page) => page.getByRole("dialog", { name: /^All notes/ });
const rows = (page: Page) => list(page).getByRole("listitem");
const search = (page: Page) => list(page).getByRole("textbox", { name: "Search notes" });
const editor = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });

const LONG = Array.from({ length: 60 }, (_, i) => `<p>Line ${i + 1} of the night.</p>`).join("");
const mark = (id: string, words: string) => `<p><mark data-n="${id}">${words}</mark></p>`;

function withNotes(): Story {
  const story = example();
  const note = (id: string, scene: string, passage: string, text: string): Idea => ({
    ...{
      id,
      text,
      type: "event",
      x: 0,
      y: 0,
      where: "board",
      reason: "",
      color: null,
      drawing: "",
    },
    tags: [],
    became: [],
    belongsTo: [],
    passages: [{ id, scene, words: passage }],
  });
  const texts: Readonly<Record<string, object>> = {
    sash: { precis: mark("na", "a grey morning") },
    srose: { text: LONG + mark("nr", "the last petal") },
    sfog: { precis: mark("nf", "no way back") },
  };
  return {
    ...story,
    scenes: story.scenes.map((scene) => ({ ...scene, ...texts[scene.id] })),
    tags: [
      {
        ...{ id: "tg", name: "Grief", type: "theme", icon: "", description: "", color: "#aa0000" },
        ...{ otherNames: [], notes: "" },
      },
    ],
    ideas: [
      note("nf", "sfog", "no way back", ""),
      {
        ...note("nr", "srose", "the last petal", "Who saw it?"),
        tags: [],
        became: [{ kind: "tag", id: "tg" }],
      },
      note("na", "sash", "a grey morning", "Colder"),
    ],
  };
}

test("all notes are listed in story order, searched and narrowed down", async ({ page }) => {
  await openScenes(page, withNotes());
  await openAllNotes(page);
  await expect(list(page)).toHaveAccessibleName("All notes: 3 notes in 3 scenes");
  await expect(search(page)).toBeFocused();
  await expect(rows(page)).toHaveText([
    /Ash · Arrival.*“a grey morning”.*Colder/,
    /Rose · Storm.*“the last petal”.*Who saw it\?.*Tag: Grief/,
    /Fog · Unplaced.*“no way back”/,
  ]);
  await expectAccessible(page);

  await search(page).fill("GRE");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).locator("mark")).toHaveText(["gre"]);
  await expectAccessible(page);
  await search(page).fill("nothing like it");
  await expect(list(page).getByText("No notes match.")).toBeVisible();
  await search(page).fill("");

  await list(page).getByLabel("Order").selectOption("By tag");
  await expect(rows(page).first()).toContainText("Rose");
  await button(page, "Grief").click();
  await expect(rows(page)).toHaveCount(1);
  await list(page).getByLabel("Chapter").selectOption("Arrival");
  await expect(rows(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Scenes" })).toBeFocused();
});

test("a row goes to the note and its passage, also in a chapter that doesn't show", async ({
  page,
}) => {
  await openScenes(page, withNotes());
  await chooseChapters(page, "Arrival");
  await expect(page.locator('[data-scene="srose"]')).toHaveCount(0);
  await openAllNotes(page);
  await search(page).fill("petal");
  await page.keyboard.press("Tab");
  await rows(page).getByRole("button").first().focus();
  await page.keyboard.press("Enter");
  await expect(list(page)).toHaveCount(0);
  await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue("Rose");
  await expect(editor(page).locator('[data-note="nr"]')).toBeInViewport();
  const notes = editor(page).getByRole("region", { name: "Notes" });
  await expect(notes.locator('[data-chosen="true"]')).toContainText("the last petal");
  await expect(page.locator('[data-scene="srose"]')).toHaveCount(1);
  expect(await page.evaluate(() => document.activeElement?.closest("dialog"))).toBeNull();
  await editor(page).getByRole("button", { name: "Close Scene Inspector" }).click();
  await expect(chapterChooser(page)).toBeFocused();
});

test("the list follows changes, and says when it is empty", async ({ page }) => {
  await page.clock.install();
  await openScenes(page, withNotes());
  await openAllNotes(page);
  await rows(page).first().getByRole("button").first().click();
  const words = editor(page).getByRole("textbox", { name: "Note on “a grey morning”" });
  await words.fill("Warmer");
  await words.blur();
  await openAllNotes(page);
  await expect(rows(page).first()).toContainText("Warmer");
  await button(page, "Close").click();
  await page.clock.runFor(1000);
  await editor(page).getByRole("button", { name: "Delete the note on “a grey morning”" }).click();
  await openAllNotes(page);
  await expect(list(page)).toHaveAccessibleName("All notes: 2 notes in 2 scenes");
  await page.mouse.click(2, 2);
  await expect(list(page)).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await openAllNotes(page);
  await expect(rows(page)).toHaveCount(3);
});

test("without notes it says how to add one", async ({ page }) => {
  await openScenes(page);
  await storySearch(page).click();
  await searchIn(page, "Notes").click();
  await expect(searching(page)).toContainText("No notes yet. Highlight a passage in a scene");
  await expectAccessible(page);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("the list fits, and a tap goes to the passage", async ({ page }) => {
    await openScenes(page, withNotes());
    await openAllNotes(page);
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await rows(page).nth(1).getByRole("button").first().tap();
    await expect(editor(page).locator('[data-note="nr"]')).toBeInViewport();
  });
});
