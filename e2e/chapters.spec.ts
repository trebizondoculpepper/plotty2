import {
  chapterBar,
  chapterBox,
  chapterChooser,
  chapterList,
  chooseChapters,
  closeChapterList,
} from "./chapterBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, closeAutosaveNews, openBlank } from "./open.ts";
import { expectInFile } from "./storyTitle.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page) => page.getByRole("dialog");
const words = (page: Page, name: string) => chapterList(page).getByText(name, { exact: true });
const rows = (page: Page) => chapterList(page).locator("[data-chapter]");

/** Looks into the list, which stays as it was: open or closed. */
async function expectChapters(page: Page, ...names: string[]) {
  const wasOpen = await chapterList(page).isVisible();
  if (!wasOpen) await chapterChooser(page).click();
  await expect(rows(page)).toHaveText(names);
  if (!wasOpen) await closeChapterList(page);
}

/** What the button says about the choice. */
const expectChosen = (page: Page, what: string) =>
  expect(chapterBar(page).locator("[aria-haspopup]").first()).toHaveText(`Chapters: ${what}▾`);

async function expectScenes(page: Page, ...names: string[]) {
  const scenes = page.getByRole("listbox", { name: "Scenes" }).getByRole("option");
  await expect(scenes).toHaveCount(names.length);
  for (const [i, name] of names.entries()) await expect(scenes.nth(i)).toHaveAccessibleName(name);
}

/** Arrival has Ash and Snow, Storm has Rose, Home is empty, and Fog is unplaced. */
function example(): Story {
  const blank = newStory("Cinder");
  const scene = (title: string, chapter: string | null, words: Partial<Scene> = {}): Scene => {
    const rest = {
      prompt: "",
      precis: "",
      text: "",
      notes: "",
      tags: [],
      color: null,
      stamps: [],
      importance: 2 as const,
      target: null,
    };
    return { id: `s${title.toLowerCase()}`, chapter, title, ...rest, ...words };
  };
  const mara = { tag: "tmara", intensity: 0, role: "" };
  const look = { otherNames: [], color: "#aa3333" as const, icon: "", description: "", notes: "" };
  return {
    ...blank,
    chapters: ["Arrival", "Storm", "Home"].map((title) => ({
      id: `c${title.toLowerCase()}`,
      color: null,
      title,
      notes: "",
    })),
    scenes: [
      scene("Ash", "carrival", {
        text: "<p>Three words here</p>",
        notes: "<p>Why?</p>",
        tags: [mara],
      }),
      scene("Snow", "carrival"),
      scene("Rose", "cstorm", { tags: [mara] }),
      scene("Fog", null),
    ],
    tags: [{ ...look, id: "tmara", name: "Mara", type: "location" }],
  };
}

async function load(page: Page, story: Story) {
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Load story");
  const buffer = Buffer.from(writeStory(story));
  await (await chooser).setFiles({ name: "Cinder.story.ts", mimeType: "text/plain", buffer });
}

test.beforeEach(async ({ page }) => {
  await openBlank(page);
  await load(page, example());
  await expectChapters(page, "Arrival", "Storm", "Home");
  await closeAutosaveNews(page);
});

test("the wheel shows the chosen chapters, and the unplaced scenes always", async ({ page }) => {
  await expectChosen(page, "All");
  await expectScenes(page, "Ash", "Snow", "Rose", "Fog");
  await chapterChooser(page).click();
  await expect(chapterBox(page, "All chapters")).toBeChecked();
  await expect(chapterBox(page, "Storm")).not.toBeChecked();
  await words(page, "Storm").click();
  await expect(chapterBox(page, "Storm")).toBeChecked();
  await expect(chapterBox(page, "All chapters")).not.toBeChecked();
  await expectAccessible(page);
  await closeChapterList(page);
  await expectChosen(page, "Storm");
  await expectScenes(page, "Rose", "Fog");
  await expectAccessible(page);

  // The first chosen one has the focus when the list opens again.
  await chapterChooser(page).click();
  await expect(chapterBox(page, "Storm")).toBeFocused();
  await words(page, "Arrival").click();
  await closeChapterList(page);
  await expectChosen(page, "2 of 3");
  await expect(chapterChooser(page)).toHaveAccessibleDescription("Arrival, Storm");
  await chapterChooser(page).click();
  await words(page, "Arrival").click();
  await words(page, "Storm").click();
  await expect(chapterBox(page, "All chapters")).toBeChecked();
  // There is nothing else that this could mean.
  await words(page, "All chapters").click();
  await expect(chapterBox(page, "All chapters")).toBeChecked();
  await expectChosen(page, "All");

  // A range goes from the one before, by the words or the box.
  await words(page, "Home").click();
  await expectScenes(page, "Fog");
  await words(page, "Arrival").click({ modifiers: ["Shift"] });
  await expectChosen(page, "3 of 3");
  await chapterBox(page, "Storm").click({ modifiers: ["Shift"] });
  await expectChosen(page, "2 of 3");
  await expect(chapterBox(page, "Arrival")).not.toBeChecked();
  await closeChapterList(page);

  await chooseChapters(page, "Storm");
  // The choice is no part of the story.
  await expectInFile(page, true);
  for (const view of ["Threads", "Tags"]) {
    await page.getByRole("tab", { name: view }).click();
    await expect(page.getByText("This view shows the whole story")).toBeVisible();
  }
  await chooseChapters(page);
  await expect(page.getByText("This view shows the whole story")).toHaveCount(0);
});

test("a chapter is added at the end, and nothing else changes", async ({ page }) => {
  await chooseChapters(page, "Storm");
  await button(page, "Add a chapter").click();
  const field = page.getByRole("textbox", { name: "Title of the new chapter" });
  await expect(field).toBeFocused();
  await page.keyboard.type("Mist");
  await page.keyboard.press("Escape");
  await expect(button(page, "Add a chapter")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.type("  ");
  await page.keyboard.press("Enter");
  await expectChapters(page, "Arrival", "Storm", "Home");
  await button(page, "Add a chapter").press("Enter");
  await page.keyboard.type("Winter");
  await page.keyboard.press("Enter");
  await expectChapters(page, "Arrival", "Storm", "Home", "Winter");
  await expectChosen(page, "Storm");
  await button(page, "Add a chapter").press("Enter");
  await page.keyboard.type("Spring");
  await page.getByRole("heading", { level: 1 }).click();
  await expectChapters(page, "Arrival", "Storm", "Home", "Winter", "Spring");
});

test("a chapter is renamed by a double click, or by the keys", async ({ page }) => {
  await chapterChooser(page).click();
  await words(page, "Storm").dblclick();
  const field = page.getByRole("textbox", { name: "New title of Storm" });
  await expect(field).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.type("Nothing");
  await page.keyboard.press("Escape");
  // That was for the field, and the list is still open.
  await expect(chapterBox(page, "Storm")).toBeFocused();
  await words(page, "Storm").dblclick();
  await page.keyboard.type("The gale");
  await page.keyboard.press("Enter");
  await expect(chapterBox(page, "The gale")).toBeFocused();
  // The two clicks have undone each other.
  await expect(chapterBox(page, "All chapters")).toBeChecked();
  await chapterBox(page, "The gale").check();
  await closeChapterList(page);

  await button(page, "Rename").click();
  await page.keyboard.type("Nothing");
  await page.keyboard.press("Escape");
  await expect(button(page, "Rename")).toBeFocused();
  await expectChapters(page, "Arrival", "The gale", "Home");
  await button(page, "Rename").click();
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Enter");
  await expectChosen(page, "Untitled chapter");
  await expectChapters(page, "Arrival", "Untitled chapter", "Home");
  await chooseInMenu(page, "Undo");
  await expectChapters(page, "Arrival", "Storm", "Home");
});

test("a chapter is dragged to another place, with its scenes", async ({ page }) => {
  const middle = async (name: string, part: number) => {
    const box = await rows(page).filter({ hasText: name }).boundingBox();
    if (!box) throw new Error(`${name} doesn't show`);
    return [box.x + box.width / 2, box.y + box.height * part] as const;
  };
  const drag = async (name: string, to: readonly [number, number]) => {
    await page.mouse.move(...(await middle(name, 0.5)));
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 5 });
  };
  await chapterChooser(page).click();
  await drag("Storm", await middle("Arrival", 0.2));
  await expect(chapterList(page).locator("[data-side=before]")).toHaveText(/Arrival/);
  await page.mouse.up();
  await expectChapters(page, "Storm", "Arrival", "Home");
  await expectScenes(page, "Rose", "Ash", "Snow", "Fog");
  // A drag is no click.
  await expect(chapterBox(page, "All chapters")).toBeChecked();
  await drag("Storm", await middle("Home", 0.8));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  // It was for the drag, and the list is still open.
  await expect(chapterList(page)).toBeVisible();
  await expectChapters(page, "Storm", "Arrival", "Home");
  await closeChapterList(page);
  await chooseInMenu(page, "Undo");
  await expectChapters(page, "Arrival", "Storm", "Home");
});

test("the keys reach, choose and move chapters", async ({ page }) => {
  await chapterChooser(page).focus();
  await page.keyboard.press("Enter");
  await expect(chapterBox(page, "All chapters")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(chapterBox(page, "Storm")).toBeFocused();
  await expect(chapterBox(page, "All chapters")).toBeChecked();
  await page.keyboard.press("Space");
  await expect(chapterBox(page, "Storm")).toBeChecked();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(chapterBox(page, "Home")).toBeChecked();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Shift+Space");
  for (const name of ["Arrival", "Storm", "Home"]) {
    await expect(chapterBox(page, name)).toBeChecked();
  }
  await closeChapterList(page);
  await expectChosen(page, "3 of 3");
  await expect(button(page, "Rename")).toHaveCount(0);

  await chooseChapters(page, "Home");
  await page.keyboard.press("Tab");
  await expect(button(page, "Add a chapter")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(button(page, "Move earlier")).toBeFocused();
  await page.keyboard.press("Enter");
  await expectChapters(page, "Arrival", "Home", "Storm");
  await button(page, "Move later").click();
  await expectChapters(page, "Arrival", "Storm", "Home");
  await expect(button(page, "Move later")).toBeDisabled();
});

test("deleting a chapter with scenes asks for its name, and undo brings it back", async ({
  page,
}) => {
  await chooseChapters(page, "Arrival");
  await button(page, "Delete").click();
  await expect(dialog(page)).toHaveAccessibleName("Delete “Arrival”?");
  await expect(dialog(page)).toContainText(
    "remove 2 scenes, 3 words of text and 1 note from the Jotter.",
  );
  await expect(dialog(page)).toContainText("Tags that are also in other chapters: Mara.");
  const cancel = dialog(page).getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeFocused();
  await expectAccessible(page);
  await cancel.click();
  await expectChapters(page, "Arrival", "Storm", "Home");

  await button(page, "Delete").click();
  const sure = dialog(page).getByRole("button", { name: "Delete chapter" });
  await expect(sure).toBeDisabled();
  const download = page.waitForEvent("download");
  await dialog(page).getByRole("button", { name: "Download a copy" }).click();
  expect((await download).suggestedFilename()).toBe("Cinder.story.ts");
  await expect(dialog(page).getByRole("status")).toHaveText(
    "Cinder.story.ts was handed to the browser to download.",
  );
  await dialog(page).getByRole("textbox").fill("Arrive");
  await expect(sure).toBeDisabled();
  await dialog(page).getByRole("textbox").fill(" arrival ");
  await sure.click();
  await expect(chapterChooser(page)).toBeFocused();
  await expectChosen(page, "All");
  await expectChapters(page, "Storm", "Home");
  await expectScenes(page, "Rose", "Fog");
  await chooseInMenu(page, "Undo");
  await expectChapters(page, "Arrival", "Storm", "Home");
  await expectChosen(page, "All");
  await expectScenes(page, "Ash", "Snow", "Rose", "Fog");
});

test("an empty chapter goes without its name, and the last one stays", async ({ page }) => {
  for (const [name, rest] of [
    ["Home", ["Arrival", "Storm"]],
    ["Storm", ["Arrival"]],
  ] as const) {
    await chooseChapters(page, name);
    await button(page, "Delete").click();
    if (name === "Home") await expect(dialog(page)).toContainText("This chapter has no scenes.");
    else await expect(dialog(page)).toContainText("remove 1 scene.");
    if (name === "Storm") await dialog(page).getByRole("textbox").fill(name);
    await dialog(page).getByRole("button", { name: "Delete chapter" }).click();
    await expectChapters(page, ...rest);
  }
  await chooseChapters(page, "Arrival");
  await expect(button(page, "Rename")).toBeVisible();
  await expect(button(page, "Delete")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });

  test("everything is done by touch, and many chapters scroll in the list", async ({ page }) => {
    for (const name of ["The long winter", "Spring"]) {
      await button(page, "Add a chapter").tap();
      await page.keyboard.type(name);
      await page.keyboard.press("Enter");
    }
    await chapterChooser(page).tap();
    await words(page, "Spring").tap();
    await expect(chapterBox(page, "Spring")).toBeChecked();
    await expectAccessible(page);
    await page.touchscreen.tap(380, 690);
    await expect(chapterList(page)).toHaveCount(0);
    await button(page, "Move earlier").tap();
    await expectChapters(page, "Arrival", "Storm", "Home", "Spring", "The long winter");
    await button(page, "Delete").tap();
    await dialog(page).getByRole("button", { name: "Delete chapter" }).tap();
    await expectChapters(page, "Arrival", "Storm", "Home", "The long winter");
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test("a finger that holds a chapter drags it", async ({ page }) => {
    const finger = await page.context().newCDPSession(page);
    await chapterChooser(page).tap();
    // The rows can be dragged a moment after the list opens, sooner than any finger gets there.
    await page.waitForTimeout(100);
    const box = await rows(page).filter({ hasText: "Arrival" }).boundingBox();
    const goal = await rows(page).filter({ hasText: "Storm" }).boundingBox();
    if (!box || !goal) throw new Error("The chapters don't show");
    const x = box.x + box.width / 2;
    const [from, to] = [box.y + box.height / 2, goal.y + goal.height * 0.8];
    const send = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
      finger.send("Input.dispatchTouchEvent", { type, touchPoints: y ? [{ x, y }] : [] });
    await send("touchStart", from);
    await page.waitForTimeout(400);
    for (const part of [0.25, 0.5, 0.75, 1]) await send("touchMove", from + (to - from) * part);
    await expect(chapterList(page).locator("[data-side=after]")).toHaveText(/Storm/);
    await send("touchEnd");
    await expectChapters(page, "Storm", "Arrival", "Home");
  });

  test("sixty chapters scroll in the list, which stays inside the window", async ({ page }) => {
    const story = example();
    const chapters = Array.from({ length: 60 }, (_, i) => ({
      ...story.chapters[0],
      id: `c${i}`,
      title: `Part ${i + 1}`,
    }));
    await load(page, {
      ...story,
      chapters,
      scenes: story.scenes.map((scene) => ({ ...scene, chapter: scene.chapter && "c0" })),
    });
    await chapterChooser(page).tap();
    await page.keyboard.press("End");
    await expect(chapterBox(page, "Part 60")).toBeFocused();
    await expect(chapterBox(page, "Part 60")).toBeInViewport();
    const box = await chapterList(page).boundingBox();
    if (!box) throw new Error("There is no list");
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(700);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
