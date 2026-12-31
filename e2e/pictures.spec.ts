import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { addPicture } from "../src/model/pictures.ts";
import type { Story } from "../src/model/story.ts";
import { addTag, editTag } from "../src/model/tags.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { autosave, expectAutosaved, storyTab } from "./autosaved.ts";
import { expectSaid } from "./byName.ts";
import { chooseInMenu, closeAutosaveNews, loadFile, openBlank } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { expectTitle, rename } from "./storyTitle.ts";

/** An image as a browser makes it, so that it is a real one. */
const image = (page: Page, color: string, type: string) =>
  page.evaluate(
    ([fill, kind]) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 768;
      const pen = canvas.getContext("2d");
      if (!pen) throw new Error("No canvas");
      pen.fillStyle = fill;
      pen.fillRect(100, 100, 600, 500);
      return canvas.toDataURL(kind);
    },
    [color, type] as const,
  );

/** The example, in which Mara has two pictures. */
async function withPictures(page: Page): Promise<Story> {
  const tagged = addTag({ ...example(), title: "Two of Mara" }, "Mara");
  if (!tagged.ok) throw new Error(tagged.problem);
  const { id } = tagged.thing;
  const told = editTag(tagged.story, id, { description: "<p>Tall, with a scar.</p>" });
  if (!told.ok) throw new Error(told.problem);
  let { story } = told;
  for (const [source, color, type] of [
    ["Tall, with a scar.", "teal", "image/png"],
    ["Tall, with a scar, older.", "maroon", "image/webp"],
  ] as const) {
    const edit = addPicture(story, id, { source, image: await image(page, color, type) });
    if (!edit.ok) throw new Error(edit.problem);
    ({ story } = edit);
  }
  return story;
}

async function saved(page: Page): Promise<string> {
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Save story");
  return readFile(await (await download).path(), "utf8");
}

test("two pictures of a tag survive a refresh and a file", async ({ page }) => {
  await openBlank(page);
  const story = await withPictures(page);
  await loadFile(page, story, "Two of Mara");
  await closeAutosaveNews(page);
  await storyTab(page).click();
  const file = page.getByRole("region", { name: "Story file" });
  await expect(file).toContainText(/A file of it holds 2 pictures, which take up \d+ kB\./);
  await expectAccessible(page);
  await page.getByRole("tab", { name: "Tags" }).click();
  await expectAutosaved(page);
  await page.reload();
  await expectTitle(page, "Two of Mara");
  // A change makes the file differ from the last one, so that nothing asks first.
  await rename(page, "Mara twice");
  expect(await saved(page)).toBe(writeStory({ ...story, title: "Mara twice" }));
});

test("without room for a picture, the words are kept and the picture is named", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openBlank(page);
  const story = await withPictures(page);
  await page.evaluate(() => {
    const put: unknown = Reflect.get(IDBObjectStore.prototype, "put");
    if (typeof put !== "function") throw new Error("No store");
    const inPlace = function (this: IDBObjectStore, copy: { images?: unknown[] }): unknown {
      if ((copy.images?.length ?? 0) > 1) throw new DOMException("Full", "QuotaExceededError");
      return Reflect.apply(put, this, [copy]);
    };
    Object.assign(IDBObjectStore.prototype, { put: inPlace });
    Object.assign(globalThis, {
      makeRoom: () => Object.assign(IDBObjectStore.prototype, { put }),
    });
  });
  await loadFile(page, story, "Two of Mara");
  await rename(page, "Mara twice");
  const trouble = page.getByRole("region", { name: "Autosave problem" });
  await expect(trouble.getByRole("alert")).toHaveText(
    "Not every picture is autosaved. This browser has no room for a picture of “Mara”. Everything else is kept. Save the story to a file to keep all of it.",
  );
  await expect(storyTab(page)).toHaveAccessibleDescription("Not every picture is autosaved.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  // On the wheel, in so low a window, the tools at the bottom can lie over its gear.
  await storyTab(page).click();
  await expectAccessible(page);
  await expect(autosave(page)).toContainText("It lacks pictures that there was no room for.");
  await trouble.getByRole("button", { name: "Try again" }).press("Enter");
  await expectSaid(page, "It still can’t be kept.");

  // The file has them all.
  const download = page.waitForEvent("download");
  await trouble.getByRole("button", { name: "Save story" }).click();
  const file = await readFile(await (await download).path(), "utf8");
  expect(file).toBe(writeStory({ ...story, title: "Mara twice" }));

  // Handing over a file keeps a copy too. That is done before there is room, or it would be whole.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const answer = <Result>(request: IDBRequest<Result>) =>
          new Promise<Result>((resolve, reject) => {
            request.addEventListener("success", () => resolve(request.result));
            request.addEventListener("error", () => reject(new Error("No answer")));
          });
        const database = await answer(indexedDB.open("plotty"));
        const copies = database.transaction("copies").objectStore("copies");
        const found: unknown = await answer(copies.getAll());
        database.close();
        return JSON.stringify(found).includes('"inFile"');
      }),
    )
    .toBe(true);
  await page.evaluate("makeRoom()");
  await trouble.getByRole("button", { name: "Try again" }).press("Enter");
  await expect(trouble).toHaveCount(0);
  await expectSaid(page, "Autosave works again.");
  await page.reload();
  await expectTitle(page, "Mara twice");
  await expect(page.getByRole("region", { name: "Autosaved copies" })).toHaveCount(0);
});

test("one picture stands for a scene, by keys, until the author takes words only", async ({
  page,
}) => {
  await openBlank(page);
  let story: Story = { ...example(), title: "Ash twice" };
  for (const [source, color] of [
    ["She sweeps.", "teal"],
    ["", "maroon"],
  ] as const) {
    const edit = addPicture(story, "sash", {
      source,
      image: await image(page, color, "image/png"),
    });
    if (!edit.ok) throw new Error(edit.problem);
    ({ story } = edit);
  }
  await openScenes(page, story);
  const openInspector = async (scene: string) => {
    await page.locator(`[data-scene="${scene}"]`).click({ position: { x: 100, y: 4 } });
    const inspector = page.getByRole("region", { name: "Scene Inspector" });
    if (!(await inspector.isVisible())) {
      await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
    }
    return inspector;
  };
  const inspector = await openInspector("sash");
  const choice = inspector.getByRole("group", { name: "Picture for this scene" });
  const radio = (name: string) => choice.getByRole("radio", { name, exact: true });
  await expect(radio("Words only")).toBeChecked();
  await expect(radio("Picture 1")).toHaveAccessibleDescription("She sweeps.");
  await expect(radio("Picture 2")).toHaveAccessibleDescription("Without a description");

  await radio("Words only").focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(radio("Picture 2")).toBeChecked();
  await expect(radio("Picture 2")).toBeFocused();
  await expect(inspector.getByText("Picture 2 stands for this scene.")).toBeAttached();
  await expectAccessible(page);
  await expectAutosaved(page);

  await page.reload();
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await openInspector("sash");
  await expect(radio("Picture 2")).toBeChecked();
  await expect(choice.locator("img")).toHaveCount(2);

  await radio("Words only").check();
  await expect(radio("Picture 2")).not.toBeChecked();
  await expect(choice.locator("img")).toHaveCount(2);
  await expectAutosaved(page);
  await page.reload();
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await openInspector("sash");
  await expect(radio("Words only")).toBeChecked();
  await expect(choice.locator("img")).toHaveCount(2);

  // A scene without pictures has nothing to choose.
  await openInspector("ssnow");
  await expect(choice).toHaveCount(0);

  await openInspector("sash");
  for (const skin of SKIN_NAMES) {
    await test.step(skin, async () => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await choose(page, skin);
      await page.setViewportSize({ width: 320, height: 640 });
      await radio("Picture 2").scrollIntoViewIfNeeded();
      const [box, frame] = [await choice.boundingBox(), await inspector.boundingBox()];
      expect(box && frame && box.x + box.width <= frame.x + frame.width).toBe(true);
      await expectAccessible(page);
    });
  }
});
