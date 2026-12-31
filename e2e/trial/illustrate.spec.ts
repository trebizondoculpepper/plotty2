import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { addPicture } from "../../src/model/pictures.ts";
import type { TagTypeId } from "../../src/model/tagTypes.ts";
import { expectAccessible } from "../accessible.ts";
import { expectSaid } from "../byName.ts";
import { inspectorNamed } from "../inspector.ts";
import { DOT } from "../dot.ts";
import { chooseInMenu, openKept } from "../open.ts";
import { example } from "../scenes.ts";
import { choose, SKIN_NAMES } from "../skins.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const preview = (page: Page) => page.getByRole("dialog", { name: /^Illustration of / });
const words = (page: Page) => preview(page).getByRole("textbox", { name: "Text to send" });
const tagInspector = (page: Page) => inspectorNamed(page, "Tag Inspector");

function described() {
  const story = example();
  const tag = (id: string, name: string, type: TagTypeId, description: string) => ({
    id,
    name,
    type,
    description,
    icon: "",
    color: null,
    otherNames: [],
    notes: "Nobody may see this.",
  });
  return {
    ...story,
    tags: [
      tag("tmara", "Mara", "character", "<p>Tall, with one glove.</p>"),
      tag("thall", "The hall", "location", "<p>Mirrors on every wall.</p>"),
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      precis: scene.title === "Ash" ? "<p>She sweeps.</p>" : "",
      tags: ["tmara", "thall"].map((id) => ({ tag: id, intensity: 1, role: "" })),
    })),
  };
}

async function openTag(page: Page, name: string) {
  await page.getByRole("tab", { name: "Threads" }).click();
  await button(page, name).last().click();
  await expect(tagInspector(page)).toBeFocused();
}

test("a character and a location are previewed, and changing or cancelling reaches nothing", async ({
  page,
}) => {
  await openKept(page, described());
  await openTag(page, "Mara");
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  const open = button(page, "Preview an illustration…");
  await open.press("Enter");
  await expect(preview(page)).toHaveAccessibleName("Illustration of Mara");
  await expect(words(page)).toBeFocused();
  await expect(words(page)).toHaveValue(
    "An illustration of a character called “Mara”.\n\nTall, with one glove.",
  );
  await expect(preview(page)).toContainText("Nothing has been sent.");
  await expect(preview(page)).toContainText(
    "Trial Pictures charges about 4 cents for each picture.",
  );
  await preview(page).getByRole("combobox", { name: "Sent to" }).selectOption("Trial Sketches");
  await expect(preview(page)).toContainText("Your provider may charge you for this.");
  await expectAccessible(page);

  await words(page).fill("A dragon.");
  await button(page, "Start again from the description").press("Enter");
  await expect(words(page)).toHaveValue(/one glove/);
  await words(page).fill("A dragon.");
  // Only the preview closes.
  await page.keyboard.press("Escape");
  await expect(preview(page)).toHaveCount(0);
  await expect(open).toBeFocused();
  await open.press("Enter");
  await expect(words(page)).toHaveValue(/one glove/);
  await button(page, "Cancel").press("Enter");

  await tagInspector(page)
    .getByRole("combobox", { name: "Tag" })
    .selectOption({ label: "The hall" });
  await open.press("Enter");
  await expect(words(page)).toHaveValue(
    "An illustration of a location called “The hall”.\n\nMirrors on every wall.",
  );
  await words(page).fill("A cave.");
  await button(page, "Cancel").press("Enter");
  expect(asked).toEqual([]);
  // The story is as it was in the file, with nothing to undo.
  await button(page, "Menu").click();
  await expect(page.getByRole("menuitem", { name: /^Undo/ })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
});

test("a scene and an idea have it too, at 320 pixels and in every skin", async ({ page }) => {
  await openKept(page, described());
  await page.getByRole("tab", { name: "Ideas" }).click();
  await page.getByRole("textbox", { name: "New idea" }).fill("A glass shoe");
  await page.keyboard.press("Enter");
  await page.getByRole("region", { name: "Board" }).getByText("A glass shoe").first().dblclick();
  await button(page, "Preview an illustration…").click();
  await expect(words(page)).toHaveValue("An illustration of this idea:\n\nA glass shoe");
  await page.keyboard.press("Escape");
  await button(page, "Close Idea Inspector").click();

  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await page.getByRole("row", { name: "Ash", exact: true }).focus();
  await page.keyboard.press("Enter");
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      // The menu is behind the window at 320 pixels.
      await page.setViewportSize({ width: 1280, height: 800 });
      await choose(page, skin);
      await page.setViewportSize({ width: 320, height: 640 });
      await button(page, "Preview an illustration…").press("Enter");
      await expect(words(page)).toHaveValue(/She sweeps\.$/);
      await expectAccessible(page);
      const extra = await preview(page).evaluate((each) => each.scrollWidth - each.clientWidth);
      expect(extra).toBeLessThanOrEqual(0);
      await page.keyboard.press("Escape");
    });
  }
});

test("the author chooses who goes along with a scene, in which words and with which pictures", async ({
  page,
}) => {
  let story: Parameters<typeof addPicture>[0] = described();
  for (const name of ["young", "old, one leg missing"]) {
    const edit = addPicture(story, "tmara", { name, source: "Tall, with one glove.", image: DOT });
    if (!edit.ok) throw new Error(edit.problem);
    ({ story } = edit);
  }
  await openKept(page, story);
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await page.getByRole("row", { name: "Ash", exact: true }).focus();
  await page.keyboard.press("Enter");
  const asked: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith("data:")) asked.push(request.url());
  });
  await button(page, "Preview an illustration…").press("Enter");
  await expect(words(page)).toHaveValue("An illustration of a scene called “Ash”.\n\nShe sweeps.");

  const mara = preview(page).getByRole("checkbox", { name: "Mara", exact: true });
  const about = preview(page).getByRole("textbox", { name: "Words about Mara" });
  const pictures = preview(page).getByRole("group", { name: "Pictures of Mara to send" });
  await expect(mara).toBeChecked();
  await expect(about).toHaveValue("In it is a character called “Mara”. Tall, with one glove.");
  await expect(preview(page)).toContainText("It would send words and no picture.");
  await pictures.getByRole("checkbox", { name: "old, one leg missing" }).press("Space");
  await expect(preview(page)).toContainText("It would send words and 1 picture.");
  await expect(pictures.getByRole("checkbox", { name: "young" })).not.toBeChecked();
  await expectAccessible(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectAccessible(page);
  const extra = await preview(page).evaluate((each) => each.scrollWidth - each.clientWidth);
  expect(extra).toBeLessThanOrEqual(0);

  // Left out, nothing of Mara goes along, and the hall still does.
  await about.fill("Mara has one leg.");
  await mara.press("Space");
  await expect(about).toHaveCount(0);
  await expect(preview(page)).toContainText("It would send words and no picture.");
  await expect(preview(page).getByRole("textbox", { name: "Words about The hall" })).toBeVisible();
  await button(page, "Start again from the description").press("Enter");
  await expect(about).toHaveValue(/one glove/);
  await button(page, "Cancel").press("Enter");
  expect(asked).toEqual([]);
});

test("a result is described and kept, or discarded, and neither changes the description", async ({
  page,
}) => {
  await openKept(page, described());
  await openTag(page, "Mara");
  const open = button(page, "Preview an illustration…");
  const review = page.getByRole("dialog", { name: "New picture of Mara" });
  const shows = review.getByRole("textbox", { name: "What the picture shows" });
  const undo = () => page.getByRole("menuitem", { name: /^Undo/ });

  // Discarded, it leaves nothing to undo.
  await open.press("Enter");
  await words(page).fill("Mara on a hill.");
  await button(page, "Show a sample result").press("Enter");
  await expect(shows).toBeFocused();
  await expect(shows).toHaveValue("Mara on a hill.");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expectSaid(page, "Keep or discard the picture first.");
  await review.getByRole("button", { name: "Discard" }).press("Enter");
  await expect(review).toHaveCount(0);
  await expectSaid(page, "The picture is discarded.");
  await expect(open).toBeFocused();
  await button(page, "Menu").click();
  await expect(undo()).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");

  // It isn't kept without words.
  await open.press("Enter");
  await button(page, "Show a sample result").press("Enter");
  await shows.fill("  ");
  const keep = review.getByRole("button", { name: "Keep" });
  await expect(keep).toHaveAttribute("aria-disabled", "true");
  await keep.press("Enter");
  await expectSaid(page, "Say what the picture shows before you keep it.");
  await shows.fill("A red figure on a green hill.");
  await page.setViewportSize({ width: 320, height: 640 });
  await expectAccessible(page);
  const extra = await review.evaluate((each) => each.scrollWidth - each.clientWidth);
  expect(extra).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await keep.press("Enter");
  await expectSaid(page, "The picture is kept with Mara.");
  await expect(open).toBeFocused();

  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  const file = await readFile(await (await download).path(), "utf8");
  expect(file.match(/: Picture = \{/g)).toHaveLength(1);
  expect(file).toContain("  of: tag_tmara,\n");
  expect(file).toContain('  shows: "A red figure on a green hill.",\n');
  // What it was made from, and the description in the story, are as they were.
  expect(file.match(/Tall, with one glove\./g)).toHaveLength(2);
  const address = /image: "(data:image\/webp;base64,[^"]+)"/.exec(file)?.[1] ?? "";
  // The sample is 1600 pixels wide.
  const size = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, address);
  expect(size).toEqual([1024, 768]);

  await page.keyboard.press("ControlOrMeta+z");
  await expectSaid(page, "A picture of “Mara” is gone.");
});

test("a result that is no picture keeps nothing, and the text stays", async ({ page }) => {
  await openKept(page, described());
  await openTag(page, "Mara");
  await button(page, "Preview an illustration…").press("Enter");
  await words(page).fill("Mara on a hill.");
  await preview(page).getByRole("combobox", { name: "Sent to" }).selectOption("Trial Sketches");
  await button(page, "Show a sample result").press("Enter");
  await expect(preview(page).getByRole("alert")).toHaveText(
    "The result can’t be read as a picture. Nothing is kept, and your text is still here.",
  );
  await expect(words(page)).toHaveValue("Mara on a hill.");
  await expectAccessible(page);
});

test("a result that comes after Cancel doesn’t show", async ({ page }) => {
  await openKept(page, described());
  await openTag(page, "Mara");
  await page.clock.install();
  const review = page.getByRole("dialog", { name: "New picture of Mara" });
  const ask = async () => {
    await button(page, "Preview an illustration…").press("Enter");
    await preview(page).getByRole("combobox", { name: "Sent to" }).selectOption("Trial Paintings");
    await button(page, "Show a sample result").press("Enter");
    await expect(button(page, "Show a sample result")).toHaveAttribute("aria-disabled", "true");
  };
  await ask();
  await button(page, "Cancel").press("Enter");
  await button(page, "Preview an illustration…").press("Enter");
  await page.clock.runFor(1500);
  await expect(words(page)).toBeVisible();
  await expect(review).toHaveCount(0);
  await button(page, "Cancel").press("Enter");

  await ask();
  await page.clock.runFor(1500);
  await expect(review).toBeVisible();
});
