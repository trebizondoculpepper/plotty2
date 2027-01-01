import { message } from "./byName.ts";
import { expectAutosaved } from "./autosaved.ts";
import { expectInFile, expectTitle, rename } from "./storyTitle.ts";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { chooseInMenu, openBlank } from "./open.ts";
import { expectAccessible } from "./accessible.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Saves, and gives the file. */
async function save(page: Page, name?: string) {
  const download = page.waitForEvent("download");
  if (name === undefined) await chooseInMenu(page, "Download story");
  else await button(page, name).click();
  const file = await download;
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), "utf8") };
}

async function load(page: Page, name: string, text: string) {
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Load story");
  await (await chooser).setFiles({ name, mimeType: "video/mp2t", buffer: Buffer.from(text) });
}

test.beforeEach(async ({ page }) => {
  await openBlank(page);
});

test("a saved story opens again, and saving it once more gives the same file", async ({ page }) => {
  await expectInFile(page, false);
  await rename(page, 'A/B: the _end_ 👠 "`${x}');
  await page.getByRole("tab", { name: "Tags" }).click();
  await button(page, "+ New tag").click();
  await page.keyboard.type("Mara");
  await page.keyboard.press("Enter");
  const first = await save(page);
  expect(first.name).toBe("AB the _end_ 👠 `${x}.story.ts");
  await expectInFile(page, true);
  await rename(page, "Something else");
  await expectInFile(page, false);

  await load(page, first.name, first.text);
  await expectTitle(page, 'A/B: the _end_ 👠 "`${x}');
  await expect(page.locator("button[data-tag]", { hasText: "Mara" })).toBeVisible();
  await expectInFile(page, true);

  await chooseInMenu(page, "Download story");
  const question = page.getByRole("dialog", { name: "No changes since your last file" });
  await expect(question).toContainText(`would be identical to ${first.name}.`);
  await expectAccessible(page);
  await question.getByRole("button", { name: "Cancel" }).click();
  await expect(question).toBeHidden();
  await expect(button(page, "Menu")).toBeFocused();
  await chooseInMenu(page, "Download story");
  expect(await save(page, "Download anyway")).toEqual(first);
  await expect(question).toBeHidden();
});

test("loading is one step of undo, and the same file can be chosen twice", async ({ page }) => {
  const { text } = await save(page);
  await rename(page, "Mine");
  await load(page, "Snow.story.ts", text);
  // The file has no title.
  await expectTitle(page, "Snow");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Mine");
  await expectInFile(page, false);
  await load(page, "Snow.story.ts", text);
  await expectTitle(page, "Snow");
});

test("choosing no file changes nothing", async ({ page }) => {
  await rename(page, "Mine");
  await page.evaluate(() => {
    HTMLInputElement.prototype.click = function cancel() {
      this.dispatchEvent(new Event("cancel", { bubbles: true }));
    };
  });
  await chooseInMenu(page, "Load story");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectTitle(page, "Mine");
});

test("a file that isn't a story gives a message, and nothing in it runs", async ({ page }) => {
  const { text } = await save(page);
  await rename(page, "Mine");
  const refused = message(page, "The file wasn’t opened");
  await load(page, "notes.txt", "Buy milk");
  await expect(refused).toContainText("This isn't a story file.");
  await expectAccessible(page);
  await refused.getByRole("button", { name: "OK" }).click();
  await expect(refused).toBeHidden();

  await load(page, "trap.story.ts", `${text}\ndocument.title = "run";\n`);
  await expect(refused).toContainText("This file has more than definitions in it");
  await refused.getByRole("button", { name: "OK" }).click();
  await expectTitle(page, "Mine");
  await expect(page).toHaveTitle("Plotty: Mine");
});

test("a file with mistakes opens, and a message lists them", async ({ page }) => {
  await rename(page, "Cinder");
  const { text } = await save(page);
  const wrong = text.replace('title: "Cinder"', 'title: "Ash",\n  weather: "fog"');
  expect(wrong).not.toBe(text);
  await load(page, "Ash.story.ts", wrong);
  const list = message(page, "The story opened, but 1 thing in the file wasn’t right.");
  await expect(list.getByRole("listitem")).toHaveCount(0);
  await list.getByRole("button", { name: "Show details" }).click();
  await expect(list.getByRole("listitem")).toHaveText(/^Line \d+: .*weather/);
  await expectAccessible(page);
  await list.getByRole("button", { name: "OK" }).click();
  await expectTitle(page, "Ash");
  await expectInFile(page, false);
});

test("a refresh remembers that the story is in a file", async ({ page }) => {
  await rename(page, "Cinder");
  await save(page);
  await expectAutosaved(page);
  await page.reload();
  await expectTitle(page, "Cinder");
  await expectInFile(page, true);
});
