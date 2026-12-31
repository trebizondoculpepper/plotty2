import { expect, test, type Page } from "@playwright/test";
import { addPicture } from "../../src/model/pictures.ts";
import type { TagTypeId } from "../../src/model/tagTypes.ts";
import { expectAccessible } from "../accessible.ts";
import { inspectorNamed } from "../inspector.ts";
import { openKept } from "../open.ts";
import { example } from "../scenes.ts";
import { choose, SKIN_NAMES } from "../skins.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const preview = (page: Page) => page.getByRole("dialog", { name: /^Illustration of / });
const words = (page: Page) => preview(page).getByRole("textbox", { name: "Text to send" });
const tagWindow = (page: Page) => inspectorNamed(page, "Tag window");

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
  await expect(tagWindow(page)).toBeFocused();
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

  await tagWindow(page).getByRole("combobox", { name: "Tag" }).selectOption({ label: "The hall" });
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
  await page.getByRole("region", { name: "Board" }).getByText("A glass shoe").first().click();
  await button(page, "Preview an illustration…").click();
  await expect(words(page)).toHaveValue("An illustration of this idea:\n\nA glass shoe");
  await page.keyboard.press("Escape");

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

/** One dot, so that the test needs no service and no file. */
const DOT =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkaPhfDwAEAQGAkwqfDwAAAABJRU5ErkJggg==";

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
