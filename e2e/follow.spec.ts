import { chooseChapters } from "./chapterBar.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const tagInspector = (page: Page) => page.getByRole("region", { name: "Tag Inspector" });
const following = (page: Page) => page.getByRole("region", { name: "Following a tag" });
const book = (page: Page) => page.getByRole("article", { name: "The story" });
const steps = (page: Page) => book(page).getByRole("heading", { level: 3 });
const picked = (page: Page, name: string) =>
  page.getByRole("region", { name: "Tags to show" }).getByRole("button", { name, exact: true });

/** Ash and Rose have the shoe, Fog too but unplaced, and nothing has the clock. */
function tagged(): Story {
  const story = example();
  const look = { icon: "", description: "", otherNames: [], notes: "" };
  const own: Readonly<Record<string, object>> = {
    Ash: { precis: "<p>It is made.</p>", tags: [{ tag: "tshoe", intensity: 0, role: "made" }] },
    Snow: { text: "<p>Only snow.</p>", tags: [{ tag: "tmara", intensity: 1, role: "" }] },
    Rose: { tags: [{ tag: "tshoe", intensity: -3, role: "lost" }] },
    Fog: { text: "<p>Nowhere.</p>", tags: [{ tag: "tshoe", intensity: 1, role: "" }] },
  };
  return {
    ...story,
    tags: [
      { ...look, id: "tmara", type: "character", name: "Mara", color: "#aa3333" },
      { ...look, id: "tshoe", type: "thing", name: "Shoe", color: "#1565c0", icon: "👠" },
      { ...look, id: "tclock", type: "thing", name: "Clock", color: "#aa3333" },
    ],
    scenes: story.scenes.map((scene) => ({ ...scene, ...own[scene.title] })),
  };
}

/** Goes on with Tab until something has the focus. */
async function tabTo(page: Page, target: Locator) {
  const isThere = () => target.evaluate((element) => element === document.activeElement);
  for (let i = 0; i < 60 && !(await isThere()); i++) await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
}

/** Opens the window of a tag from Threads. */
async function openTag(page: Page, name: string) {
  await tab(page, "Threads").click();
  await button(page, "Shoe").last().click();
  if (name !== "👠 Shoe") {
    await tagInspector(page).getByRole("combobox", { name: "Tag" }).selectOption({ label: name });
  }
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
});

test("the keyboard goes from a tag to its scenes, and back to the whole story", async ({
  page,
}) => {
  await openScenes(page, tagged());
  await tab(page, "Scenes").focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(tab(page, "Threads")).toHaveAttribute("aria-selected", "true");
  await tabTo(page, button(page, "Shoe").last());
  await page.keyboard.press("Enter");
  await expect(tagInspector(page)).toBeFocused();
  await tabTo(page, tagInspector(page).getByRole("button", { name: "Read only its scenes" }));
  await page.keyboard.press("Enter");
  await expect(tagInspector(page)).toHaveCount(0);
  await expect(tab(page, "Text")).toHaveAttribute("aria-selected", "true");
  await expect(following(page)).toBeFocused();
  await expect(following(page)).toContainText("Only 2 scenes tagged 👠 Shoe, in story order");
  await expect(steps(page)).toHaveText(["Ash", "Rose"]);
  await expect(book(page)).toContainText("Intensity 0 · made");
  await expect(book(page)).toContainText("Intensity −3 · lost");
  await expect(book(page)).not.toContainText("Only snow.");
  await expect(page.getByText("1 unplaced scene isn’t part of it")).toBeVisible();
  await expectAccessible(page);

  await page.keyboard.press("Tab");
  await expect(button(page, "Show the whole story")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Scene Inspector, Ash")).toBeFocused();
  await expect(button(page, "Scene Inspector, Ash")).toHaveAccessibleDescription(
    "Intensity 0 · made 1 of 2 in Arrival",
  );
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(following(page)).toHaveCount(0);
  await expect(tab(page, "Text")).toBeFocused();
  await expect(page.getByText("Nothing is filtered now.")).toHaveCount(1);
  await expect(book(page)).toContainText("Only snow.");
  await expect(steps(page)).toHaveText(["Ash", "Snow", "Rose"]);
});

test("the tag stays picked out in Threads and Intensity until the filters are cleared", async ({
  page,
}) => {
  await openScenes(page, tagged());
  await openTag(page, "👠 Shoe");
  await tagInspector(page).getByRole("button", { name: "Read only its scenes" }).click();
  await tab(page, "Threads").click();
  await expect(picked(page, "Shoe")).toHaveAttribute("aria-pressed", "true");
  // Characters come first there, and the shoe is an object.
  await tab(page, "Intensity").click();
  await expect(page.getByRole("combobox", { name: "Show" })).toHaveValue("thing");
  await expect(picked(page, "Shoe")).toHaveAttribute("aria-pressed", "true");
  await expectAccessible(page);
  // Unticked in one of them, it still stands out in the next.
  await page.getByRole("checkbox", { name: /Shoe/ }).uncheck();
  await tab(page, "Threads").click();
  await expect(picked(page, "Shoe")).toHaveAttribute("aria-pressed", "true");
  await tab(page, "Text").click();
  await expect(steps(page)).toHaveText(["Ash", "Rose"]);
  await button(page, "Clear filters").click();
  await expect(following(page)).toHaveCount(0);
  await tab(page, "Threads").click();
  await expect(picked(page, "Shoe")).toHaveAttribute("aria-pressed", "false");
});

test("it follows the edits, and says when nothing is left", async ({ page }) => {
  await page.clock.install();
  await openScenes(page, tagged());
  await openTag(page, "👠 Shoe");
  await tagInspector(page).getByRole("button", { name: "Read only its scenes" }).click();
  await button(page, "Contents").click();
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents.getByRole("listitem")).toHaveCount(2);
  await expect(contents.getByRole("button", { name: /^\+ Add scene/ })).toHaveCount(0);
  await expect(contents.getByRole("heading", { level: 3 })).toHaveText([
    /Arrival \(1\)/,
    /Storm \(1\)/,
  ]);
  await button(page, "Contents").click();

  await button(page, "Scene Inspector, Rose").click();
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  await editor.getByRole("textbox", { name: "Title" }).fill("Thorn");
  await page.keyboard.press("Enter");
  await expect(steps(page)).toHaveText(["Ash", "Thorn"]);
  // Taking the tag away takes the scene out, and the line says so.
  await page.clock.runFor(1000);
  await editor.getByRole("button", { name: "Untag Shoe", exact: true }).click();
  await expect(following(page).getByRole("status")).toHaveText(
    "Only 1 scene tagged 👠 Shoe, in story order",
  );
  await expect(steps(page)).toHaveText(["Ash"]);
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(steps(page)).toHaveText(["Ash", "Thorn"]);
  await button(page, "Close Scene Inspector").click();

  await chooseChapters(page, "Home");
  await expect(following(page)).toContainText("No scene of the chosen chapters is tagged 👠 Shoe.");
  await chooseChapters(page);
  await expect(steps(page)).toHaveText(["Ash", "Thorn"]);
});

test("going from Threads to Encounters keeps what was chosen there while a tag is followed", async ({
  page,
}) => {
  await openScenes(page, tagged());
  await openTag(page, "👠 Shoe");
  await tagInspector(page).getByRole("button", { name: "Read only its scenes" }).click();
  await tab(page, "Threads").click();
  await expect(picked(page, "Shoe")).toHaveAttribute("aria-pressed", "true");
  await picked(page, "Mara").click();
  const shows = page.getByRole("checkbox", { name: "Show Shoe", exact: true });
  await shows.uncheck();
  for (const name of ["Encounters", "Threads"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await tab(page, name).click();
    // oxlint-disable-next-line no-await-in-loop
    await expect(picked(page, "Mara")).toHaveAttribute("aria-pressed", "true");
    // oxlint-disable-next-line no-await-in-loop
    await expect(shows).not.toBeChecked();
  }
  // From another view it is the one that is followed.
  await tab(page, "Scenes").click();
  await tab(page, "Encounters").click();
  await expect(shows).toBeChecked();
  await expect(picked(page, "Shoe")).toHaveAttribute("aria-pressed", "true");
});

test("deleting the tag ends it, also after Undo", async ({ page }) => {
  await page.clock.install();
  await openScenes(page, tagged());
  await openTag(page, "👠 Shoe");
  await tagInspector(page).getByRole("button", { name: "Read only its scenes" }).click();
  await tab(page, "Threads").click();
  await button(page, "Shoe").last().click();
  for (const name of ["Delete the tag Shoe", /^Delete tag from/]) {
    await tagInspector(page).getByRole("button", { name }).click();
  }
  await expect(tagInspector(page)).toHaveCount(0);
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(picked(page, "Shoe")).toHaveAttribute("aria-pressed", "false");
  await expect(button(page, "Clear filters")).toHaveCount(0);
  await tab(page, "Text").click();
  await expect(following(page)).toHaveCount(0);
  await expect(book(page)).toContainText("Only snow.");
});

test("the contents mark a scene that is there when the tag changes what is read", async ({
  page,
}) => {
  const story = tagged();
  await openScenes(page, {
    ...story,
    // Now the first scene of the story is one without the tag.
    scenes: story.scenes.toSorted((a, b) => Number(a.title === "Ash") - Number(b.title === "Ash")),
  });
  await tab(page, "Text").click();
  await button(page, "Contents").click();
  const marked = page
    .getByRole("navigation", { name: "Contents" })
    .locator('[aria-current="true"]');
  await expect(marked).toContainText("Snow");
  await openTag(page, "👠 Shoe");
  await tagInspector(page).getByRole("button", { name: "Read only its scenes" }).click();
  await expect(marked).toContainText("Ash");
  await button(page, "Show the whole story").click();
  await expect(marked).toHaveCount(1);
});

test("a tag without a scene says so, also from the library", async ({ page }) => {
  await openScenes(page, tagged());
  await tab(page, "Tags").click();
  await page.getByRole("button", { name: /^Clock/ }).dblclick();
  await button(page, "Read only its scenes").click();
  await expect(following(page)).toBeFocused();
  await expect(following(page)).toContainText("No placed scene is tagged Clock yet.");
  await expect(book(page)).toHaveCount(0);
  await expectAccessible(page);
  await button(page, "Show the whole story").click();
  await expect(book(page)).toContainText("Only snow.");
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a finger reads the scenes of a tag", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openScenes(page, tagged());
    await tab(page, "Threads").tap();
    await button(page, "Shoe").last().tap();
    await tagInspector(page).getByRole("button", { name: "Read only its scenes" }).tap();
    await expect(steps(page)).toHaveText(["Ash", "Rose"]);
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await button(page, "Scene Inspector, Rose").tap();
    await expect(page.getByRole("region", { name: "Scene Inspector" })).toBeVisible();
  });
});
