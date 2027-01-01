import { message } from "./byName.ts";
import { choosePlace, expectAutosaved } from "./autosaved.ts";
import { expectInFile, expectTitle, rename } from "./storyTitle.ts";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { addPicture } from "../src/model/pictures.ts";
import { editSynopsis } from "../src/model/story.ts";
import { addTag } from "../src/model/tags.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { jotter, newNote, withNotes } from "./jotterNotes.ts";
import { cover, showMyStories, titlesOnShelf } from "./myStories.ts";
import { chooseInMenu, expectCan, openBlank } from "./open.ts";
import { example } from "./scenes.ts";

/** One pixel. */
const PICTURE = {
  source: "upload",
  image:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
} as const;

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
  await chooseInMenu(page, "Upload story");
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

test("an upload adds a story each time, and never takes the place of one", async ({ page }) => {
  const { text } = await save(page);
  await rename(page, "Mine");
  await load(page, "Snow.story.ts", text);
  // The file has no title.
  await expectTitle(page, "Snow");
  await expect(message(page, "“Snow” was added to My Stories and is open.")).toBeVisible();
  await expect(button(page, "Menu")).toBeFocused();
  await expectAccessible(page);
  // Undo never leads out of it.
  await expectCan(page, "Undo", false);
  await load(page, "Snow.story.ts", text);
  // The name of the file is taken by now.
  await page.getByRole("dialog").getByRole("button", { name: "Upload" }).click();
  await expect(message(page, "Added as “Snow (2)”")).toBeVisible();
  await showMyStories(page);
  await expect(titlesOnShelf(page)).toHaveText(["Snow (2)", "Snow", "Mine"]);
  // What was open before is as it was, with its own steps.
  await cover(page, "Mine").press("Enter");
  await expectTitle(page, "Mine");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "");
});

test("all of a story comes back from its file, whatever its words are in", async ({ page }) => {
  const plain = "<p>Ärger, 雪 und <b>fett</b>, <i>schräg</i> 👠</p>";
  const noted = withNotes(editSynopsis(example(), plain), { book: plain, sash: plain });
  const tagged = done(addTag(noted, "Тень", "character"));
  const pictured = done(addPicture(tagged.story, tagged.thing.id, { ...PICTURE, name: "影" }));
  const text = writeStory({ ...pictured.story, title: "Über Größe – Тень 影" });
  await load(page, "a.story.ts", text);
  await expectTitle(page, "Über Größe – Тень 影");
  await rename(page, "Anders");
  await rename(page, "Über Größe – Тень 影");
  const file = await save(page);
  expect(file.name).toBe("Über Größe – Тень 影.story.ts");
  expect(file.text).toBe(text);
});

test("with autosave off it asks before an upload, and a bad file asks nothing", async ({
  page,
}) => {
  const { text } = await save(page);
  await choosePlace(page, "Off");
  await rename(page, "Mine");
  await load(page, "notes.md", "# Mine");
  const refused = message(page, "The file wasn’t opened");
  await refused.getByRole("button", { name: "OK" }).click();
  const asked = page.getByRole("dialog", { name: "Keep “Mine” first?" });
  await expect(asked).toHaveCount(0);
  await load(page, "Snow.story.ts", text);
  await expect(asked).toContainText("would be lost when “Snow” opens.");
  await expect(asked.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(asked).toHaveCount(0);
  await expectTitle(page, "Mine");
  await load(page, "Snow.story.ts", text);
  await asked.getByRole("button", { name: "Open without saving" }).press("Enter");
  await expectTitle(page, "Snow");
  await expect(message(page, "“Snow” is open.")).toBeVisible();
});

/** From now on the browser takes its time to say that it kept a story, until `goOn()` in the page. */
async function holdCopies(page: Page) {
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    let isHeld = true;
    IDBObjectStore.prototype.put = function (copy: unknown) {
      const request = put.call(this, copy);
      if (this.name !== "copies" || !isHeld) return request;
      const late = Object.assign(new EventTarget(), { result: null });
      request.addEventListener("success", () => {
        const goOn = () => {
          isHeld = false;
          late.dispatchEvent(new Event("success"));
        };
        Object.assign(window, { goOn });
      });
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- all that Plotty uses of it
      return late as unknown as IDBRequest<IDBValidKey>;
    };
  });
}

test("a note that is begun while an upload waits isn’t lost without a question", async ({
  page,
}) => {
  await openBlank(page);
  await rename(page, "Mine");
  await expectAutosaved(page);
  await button(page, "Jotter").click();
  await holdCopies(page);
  await rename(page, "Mine too");
  await load(page, "cinder.story.ts", writeStory(example()));
  await page.waitForFunction("window.goOn");
  await jotter(page)
    .getByRole("button", { name: /^Add note on / })
    .click();
  await newNote(jotter(page)).fill("A glass slipper");
  await page.evaluate("goOn()");
  const asked = page.getByRole("dialog", { name: "Something isn’t saved yet" });
  await expect(asked.getByRole("listitem")).toHaveText(["A new note in the Jotter"]);
  await expectTitle(page, "Mine too");
  await asked.getByRole("button", { name: "Cancel" }).click();
  await expect(newNote(jotter(page))).toHaveText("A glass slipper");
});

test("of two files the one that was chosen last opens, also when the first had to wait", async ({
  page,
}) => {
  await openBlank(page);
  await rename(page, "Mine");
  await expectAutosaved(page);
  await button(page, "Jotter").click();
  await holdCopies(page);
  await rename(page, "Mine too");
  await load(page, "first.story.ts", writeStory({ ...example(), title: "First" }));
  await page.waitForFunction("window.goOn");
  await jotter(page)
    .getByRole("button", { name: /^Add note on / })
    .click();
  await newNote(jotter(page)).fill("A glass slipper");
  await load(page, "second.story.ts", writeStory({ ...example(), title: "Second" }));
  const asked = page.getByRole("dialog", { name: "Something isn’t saved yet" });
  await expect(asked).toBeVisible();
  await page.evaluate("goOn()");
  // The first one has its chance to go on by now.
  await page.waitForTimeout(500);
  await asked.getByRole("button", { name: "Go on without it" }).click();
  await expectTitle(page, "Second");
});

test("the notice of a file that opened doesn’t hide that a later one didn’t", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Mine");
  await expectAutosaved(page);
  await holdCopies(page);
  await load(page, "first.story.ts", writeStory({ ...example(), title: "First" }));
  await expectTitle(page, "First");
  await page.waitForFunction("window.goOn");
  await load(page, "second.story.ts", "No story");
  await expect(message(page, "The file wasn’t opened")).toBeVisible();
  await page.evaluate("goOn()");
  await expectAutosaved(page);
  await page.waitForTimeout(300);
  await expect(message(page, "The file wasn’t opened")).toBeVisible();
  await expect(message(page, "“First” was added")).toHaveCount(0);
});

test("choosing no file changes nothing", async ({ page }) => {
  await rename(page, "Mine");
  await page.evaluate(() => {
    HTMLInputElement.prototype.click = function cancel() {
      this.dispatchEvent(new Event("cancel", { bubbles: true }));
    };
  });
  await chooseInMenu(page, "Upload story");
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
