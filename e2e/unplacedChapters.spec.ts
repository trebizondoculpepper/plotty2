import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { addIdea } from "../src/model/ideas.ts";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { results, search } from "./search.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

/** The example, with Pumpkin in a chapter that is outside the book, and an empty one there. */
function story(): Story {
  const plain = example();
  const [ash] = plain.scenes;
  const chapter = { color: null, notes: "" };
  return {
    ...plain,
    unplacedChapters: [
      { ...chapter, id: "ccut", title: "Cut" },
      { ...chapter, id: "cempty", title: "Later" },
    ],
    scenes: [
      ...plain.scenes,
      { ...ash, id: "spumpkin", title: "Pumpkin", chapter: "ccut", text: "<p>One two three</p>" },
    ],
  };
}

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();

test("a chapter outside the book is kept, and its scenes are unplaced in every view", async ({
  page,
}) => {
  await openScenes(page, story());
  const unplaced = page.getByRole("region", { name: "Unplaced", exact: true }).getByRole("row");
  await expect(unplaced).toHaveCount(3);
  await expect(unplaced.first()).toHaveAccessibleName("Pumpkin");
  await tab(page, "Wheel");
  await expect(page.getByRole("option", { name: "Pumpkin" })).toHaveAccessibleDescription(
    /in the unplaced Cut/,
  );
  await tab(page, "Text");
  await expect(page.getByText("3 unplaced scenes aren’t part of it")).toBeVisible();
  await expect(page.getByText("One two three")).toHaveCount(0);

  // Into the book and into another chapter outside it, with a list, and back with Undo.
  await tab(page, "Scenes");
  await unplaced.first().getByTitle("Drag to move").dblclick();
  const chapter = page
    .getByRole("region", { name: "Scene Inspector" })
    .getByRole("combobox", { name: "Chapter", exact: true });
  const chosen = chapter.getByRole("option", { selected: true });
  await expect(chosen).toHaveText("Unplaced: Cut");
  await chapter.selectOption("3. Home");
  await expect(unplaced).toHaveCount(2);
  await chooseInMenu(page, "Undo");
  await expect(chosen).toHaveText("Unplaced: Cut");
  await expect(unplaced).toHaveCount(3);
  await chapter.selectOption("Unplaced: Later");
  await expect(
    page.getByRole("status").filter({ hasText: "Pumpkin moved: 1 of 1 in the unplaced Later." }),
  ).toHaveCount(1);
  await expectAccessible(page);

  // They come back from the browser, and are in the file.
  await expectAutosaved(page);
  await page.reload();
  await expect(unplaced).toHaveCount(3);
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  const file = await readFile(await (await download).path(), "utf8");
  expect(file).toContain("chapter: chapter_cempty,");
  expect(file).toContain("  unplacedChapters: [\n    chapter_ccut,\n    chapter_cempty,\n  ],");
});

test("what is in a chapter outside the book can be found and used without dragging", async ({
  page,
}) => {
  const added = addIdea(story(), "A warm wind", "event");
  if (!added.ok) throw new Error(added.problem);
  await openScenes(page, added.story);

  await search(page).fill("Later");
  await results(page)
    .filter({ hasText: /Unplaced/ })
    .click();
  const inspector = page.getByRole("region", { name: "Chapter Inspector" });
  await expect(inspector.getByRole("heading").first()).toHaveText("Unplaced chapter 2 — Later");
  await expect(inspector.getByRole("textbox", { name: "Title" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(inspector).toHaveCount(0);

  await tab(page, "Ideas");
  await page.getByRole("button", { name: "A warm wind" }).first().press("Shift+F10");
  await page.getByRole("menuitem", { name: "Add to scene…" }).press("Enter");
  const scenes = page.getByRole("combobox", { name: "Scene", exact: true });
  await expect(scenes.locator("optgroup")).toHaveCount(4);
  await expect(scenes.locator("optgroup").last()).toHaveAttribute("label", "Unplaced: Cut");
  await scenes.selectOption("Pumpkin");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("Added to Pumpkin").first()).toBeVisible();
});
