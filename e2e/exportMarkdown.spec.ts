import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import type { Idea } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, knowsAutosave, loadFile, openBlank } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { expectInFile } from "./storyTitle.ts";

const dialog = (page: Page) => page.getByRole("dialog", { name: "Export Markdown" });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const box = (page: Page, name: string | RegExp) => dialog(page).getByRole("checkbox", { name });
const chosen = (page: Page) => dialog(page).getByRole("checkbox", { checked: true });
const exported = (page: Page, name: string) =>
  page.getByRole("status").filter({ hasText: `Exported ${name}` });

const story = () => {
  const plain = example();
  return {
    ...plain,
    scenes: plain.scenes.map((scene) =>
      scene.id === "sash"
        ? { ...scene, precis: "<p>It <b>burns</b>.</p>", text: "<p>“Fire!”</p>" }
        : scene,
    ),
  };
};

/** Exports with the choices as they are. */
async function save(page: Page) {
  const download = page.waitForEvent("download");
  await dialog(page).getByRole("button", { name: "Export" }).press("Enter");
  const file = await download;
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), "utf8") };
}

test("the first outline has the headings and the précis, and changes nothing", async ({ page }) => {
  await knowsAutosave(page);
  await openBlank(page);
  await loadFile(page, story(), story().title);
  await button(page, "Menu").press("Enter");
  await page.keyboard.press("E");
  await page.keyboard.press("Enter");
  await expect(box(page, "Story title")).toBeFocused();
  await expect(chosen(page)).toHaveCount(4);
  await expectAccessible(page);
  expect(await save(page)).toEqual({
    name: "Cinder.md",
    text: "# Cinder\n\n## Arrival\n\n### Ash\n\nIt **burns**.\n\n### Snow\n\n## Storm\n\n### Rose\n\n## Home\n",
  });
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, "Menu")).toBeFocused();
  await expect(exported(page, "Cinder.md")).toHaveCount(1);
  // It is still the story that was loaded.
  await expectInFile(page, true);
});

test("the choices of the last file come back, and those of a cancelled one don’t", async ({
  page,
}) => {
  await openScenes(page, story());
  await chooseInMenu(page, "Export Markdown");
  await box(page, "Scene headings").press("Space");
  await box(page, "Written text").press("Space");
  await box(page, "Unplaced scenes").press("Space");
  const { text } = await save(page);
  expect(text).toBe(
    "# Cinder\n\n## Arrival\n\nIt **burns**.\n\n**Text**\n\n“Fire!”\n\n## Storm\n\n## Home\n\n## Unplaced scenes\n",
  );

  await page.reload();
  await chooseInMenu(page, "Export Markdown");
  await expect(chosen(page)).toHaveCount(5);
  await expect(box(page, "Scene headings")).not.toBeChecked();
  await box(page, "Jotter notes").check();
  await page.keyboard.press("Escape");
  await expect(button(page, "Menu")).toBeFocused();
  await chooseInMenu(page, "Export Markdown");
  await expect(box(page, "Jotter notes")).not.toBeChecked();
  await box(page, "Tags").check();
  await button(page, "Cancel").click();
  await chooseInMenu(page, "Export Markdown");
  await expect(chosen(page)).toHaveCount(5);
});

test("notes go to the end of the file, each idea once, and only with the notes", async ({
  page,
}) => {
  const plain = example();
  const words = { sash: "flame", srose: "thorn" };
  const marked = (id: string, word: string) => `<p>A <mark data-n="n${id}">${word}</mark>.</p>`;
  const bell: Idea = {
    ...{ id: "ibell", text: "<p>It hurts</p><p>Twice</p>", type: "event", x: 0, y: 0 },
    ...{ where: "board", reason: "", color: null, drawing: "", tags: [], became: [] },
    belongsTo: [],
    passages: Object.entries(words).map(([scene, each]) => ({
      ...{ id: `n${scene}`, scene, words: each },
    })),
  };
  await openScenes(page, {
    ...plain,
    ideas: [bell],
    scenes: plain.scenes.map((scene) => {
      const word = new Map(Object.entries(words)).get(scene.id);
      return word === undefined ? scene : { ...scene, text: marked(scene.id, word) };
    }),
  });
  await chooseInMenu(page, "Export Markdown");
  const atEnd = box(page, /^Notes as endnotes, one for each idea/);
  await expect(atEnd).toBeDisabled();
  await expect(atEnd).not.toBeChecked();
  await expect(atEnd).toHaveAccessibleName(
    "Notes as endnotes, one for each idea · with “Notes on passages”",
  );
  await expectAccessible(page);
  await box(page, /^Notes on passages$/).press("Space");
  await expect(atEnd).toBeEnabled();
  await expect(atEnd).not.toBeChecked();
  await page.keyboard.press("Tab");
  await expect(atEnd).toBeFocused();
  await page.keyboard.press("Space");
  await expect(atEnd).toHaveAccessibleName("Notes as endnotes, one for each idea");
  await expectAccessible(page);
  for (const name of ["Story title", "Chapter headings"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await box(page, name).uncheck();
  }
  const { text } = await save(page);
  expect(text).toBe(
    "### Ash\n\n**Notes on passages**\n\n- “flame”[^1]\n\n### Snow\n\n### Rose\n\n**Notes on passages**\n\n- “thorn”[^1]\n\n[^1]: It hurts  \n    Twice\n",
  );

  // Without the notes it waits, and comes back with them.
  await page.reload();
  await chooseInMenu(page, "Export Markdown");
  await expect(atEnd).toBeChecked();
  await box(page, /^Notes on passages$/).uncheck();
  await expect(atEnd).toBeDisabled();
  await expect(atEnd).not.toBeChecked();
  await box(page, /^Notes on passages$/).check();
  await expect(atEnd).toBeChecked();
});

test("an empty outline isn’t made, and what can’t be read is as at first", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("plotty.device.outline", '["title","moon"]'));
  await openBlank(page);
  await chooseInMenu(page, "Export Markdown");
  await expect(chosen(page)).toHaveCount(4);
  await box(page, "Story title").uncheck();
  await box(page, "Chapter headings").uncheck();
  await button(page, "Export").click();
  await expect(dialog(page).getByRole("alert")).toHaveText(
    "There is nothing to export with these choices.",
  );
  await expect(chosen(page)).toHaveCount(2);
  await box(page, "Story title").check();
  await expect(dialog(page).getByRole("alert")).toBeEmpty();
  expect(await save(page)).toEqual({ name: "untitled.md", text: "# Unnamed story\n" });
});

test("a file that can’t be made says so, and the choices aren’t kept", async ({ page }) => {
  await openScenes(page, story());
  await page.evaluate(() => {
    URL.createObjectURL = () => {
      throw new Error("Full");
    };
  });
  await chooseInMenu(page, "Export Markdown");
  await box(page, "Tags").check();
  await button(page, "Export").click();
  await expect(dialog(page).getByRole("alert")).toHaveText("The browser couldn’t make the file.");
  await button(page, "Cancel").click();
  await chooseInMenu(page, "Export Markdown");
  await expect(box(page, "Tags")).not.toBeChecked();
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a finger chooses and exports at 320 pixels", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openScenes(page, { ...story(), kind: "play" });
    await button(page, "Menu").tap();
    await page.getByRole("menuitem", { name: "Export Markdown" }).tap();
    await box(page, "Act headings").tap();
    await expect(box(page, "Act headings")).not.toBeChecked();
    await box(page, /^Notes on passages$/).tap();
    await box(page, /^Notes as endnotes/).tap();
    await expect(box(page, /^Notes as endnotes/)).toBeChecked();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const download = page.waitForEvent("download");
    await button(page, "Export").tap();
    expect((await download).suggestedFilename()).toBe("Cinder.md");
  });
});
