import {
  chapterBar,
  chapterBox,
  chapterChooser,
  chapterList,
  chooseChapters,
  closeChapterList,
} from "./chapterBar.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { chooseForChapter, openChapterMenu } from "./chapterMenu.ts";
import { DOT } from "./dot.ts";
import { chooseInMenu, expectCan, loadFile, openKept } from "./open.ts";
import { expectInFile } from "./storyTitle.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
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

/** Long enough for a menu. */
async function holdFinger(page: Page, thing: Locator) {
  await thing.scrollIntoViewIfNeeded();
  const box = await thing.boundingBox();
  if (!box) throw new Error("It doesn't show");
  const finger = await page.context().newCDPSession(page);
  const touchPoints = [{ x: box.x + 20, y: box.y + box.height / 2 }];
  await finger.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
  await expect(page.getByRole("menu")).toBeVisible();
  await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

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
      angle: null,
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
  await openKept(page, example());
  await expectChapters(page, "Arrival", "Storm", "Home");
});

test("the wheel shows the chosen chapters, and the unplaced scenes always", async ({ page }) => {
  await loadFile(page, example());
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

/** A double click or the command opens it. The first click may fold what the heading stands over. */
const inspector = (page: Page) =>
  page.getByRole("region", { name: /^Chapter Inspector: Chapter \d/ });

test("a chapter has an inspector, which changes nothing until it is saved", async ({ page }) => {
  await loadFile(page, example());
  await view(page, "Scenes").click();
  await page.getByRole("button", { name: "Storm (1)" }).dblclick();
  await expect(inspector(page)).toHaveAccessibleName("Chapter Inspector: Chapter 2 — Storm");
  const title = inspector(page).getByRole("textbox", { name: "Title" });
  await expect(title).toBeFocused();
  await expectAccessible(page);
  await title.fill("Nothing");
  // A click beside it loses nothing.
  await page.mouse.click(5, 5);
  await expect(title).toHaveValue("Nothing");
  await button(page, "Cancel").click();
  await expect(inspector(page)).toHaveCount(0);
  await expectInFile(page, true);

  // The menu has the same for a finger, the keys and the voice.
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await title.fill(" The gale ");
  await inspector(page).getByRole("textbox", { name: "Notes on this chapter" }).fill("Loud.");
  await inspector(page).getByRole("button", { name: "Red", exact: true }).click();
  await title.press("Enter");
  await expect(inspector(page)).toHaveCount(0);
  await expectChapters(page, "Arrival", "The gale", "Home");

  // The number follows the order. Undo joins what is done within a moment.
  await page.waitForTimeout(800);
  await chooseForChapter(page, "The gale", "Move later");
  await chooseForChapter(page, "The gale", "Chapter Inspector");
  await expect(inspector(page)).toHaveAccessibleName("Chapter Inspector: Chapter 3 — The gale");
  await expect(inspector(page)).toContainText("Loud.");
  await expect(inspector(page).getByRole("button", { name: "Red", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "Undo");
  await chooseForChapter(page, "The gale", "Chapter Inspector");
  await expect(inspector(page)).toHaveAccessibleName("Chapter Inspector: Chapter 2 — The gale");
  await title.fill("");
  await button(page, "Save").click();
  await expectChapters(page, "Arrival", "Untitled chapter", "Home");
  await chooseForChapter(page, "Untitled chapter", "Chapter Inspector");
  await expect(inspector(page)).toHaveAccessibleName("Chapter Inspector: Chapter 2");
  await button(page, "Cancel").click();
  await chooseInMenu(page, "Undo");
  // One step takes back all that was saved at once.
  await chooseInMenu(page, "Undo");
  await expectChapters(page, "Arrival", "Storm", "Home");
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await expect(inspector(page)).not.toContainText("Loud.");
  await expect(inspector(page)).toContainText("No colour");
});

test("an inspector stands at the right, and asks before unsaved words go", async ({ page }) => {
  await loadFile(page, example());
  await view(page, "Scenes").click();
  const heading = page.getByRole("button", { name: "Storm (1)" });
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  const box = await inspector(page).boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBe(width);
  // The page beside it can be used meanwhile.
  const folded = await heading.getAttribute("aria-expanded");
  await heading.click();
  await expect(heading).not.toHaveAttribute("aria-expanded", String(folded));
  await expect(inspector(page)).toBeVisible();

  await chooseForChapter(page, "Storm", "Chapter Inspector");
  const title = inspector(page).getByRole("textbox", { name: "Title" });
  await page.keyboard.type("The gale");
  await page.keyboard.press("Escape");
  await expect(inspector(page).getByRole("alert")).toHaveText("Some changes aren’t saved.");
  await expect(button(page, "Keep editing")).toBeFocused();
  await expectAccessible(page);
  // Pressing it again and again loses nothing.
  await page.keyboard.press("Escape");
  await expect(title).toBeFocused();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Enter");
  await expect(title).toHaveValue(/The gale/);
  await expect(title).toBeFocused();
  // A button at the end gets the focus back too.
  await button(page, "Cancel").focus();
  await page.keyboard.press("Escape");
  await expect(button(page, "Save")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(button(page, "Cancel")).toBeFocused();
  await button(page, "Close Chapter Inspector").click();
  await button(page, "Discard changes").click();
  await expect(inspector(page)).toHaveCount(0);
  await expectInFile(page, true);
});

test.describe("on a narrow page", () => {
  test.use({ viewport: { width: 320, height: 480 }, hasTouch: true });

  test("an inspector fits it, and scrolls between its heading and its buttons", async ({
    page,
  }) => {
    await view(page, "Scenes").click();
    await chooseForChapter(page, "Storm", "Chapter Inspector");
    const box = await inspector(page).boundingBox();
    expect(box).toMatchObject({ x: 0, width: 320 });
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(480);
    await inspector(page).getByRole("button", { name: "Deep pink" }).focus();
    await expect(inspector(page).getByRole("button", { name: "Deep pink" })).toBeInViewport();
    await expect(button(page, "Save")).toBeInViewport({ ratio: 1 });
    expect(await inspector(page).evaluate((each) => each.scrollWidth - each.clientWidth)).toBe(0);
    await expectAccessible(page);
    await button(page, "Close Chapter Inspector").tap();
    await expect(inspector(page)).toHaveCount(0);
  });
});

test("a double click on a chapter opens its inspector in Overview and on the wheel", async ({
  page,
}) => {
  await loadFile(page, example());
  // A band is bent, so its middle is elsewhere.
  await page.locator('[data-band="cstorm"] text').dblclick();
  await expect(inspector(page)).toHaveAccessibleName("Chapter Inspector: Chapter 2 — Storm");
  await button(page, "Cancel").click();
  await view(page, "Scenes").click();
  await button(page, "Overview").click();
  const heading = page.getByRole("button", { name: "Storm (1)" });
  await heading.dblclick();
  await expect(inspector(page)).toHaveAccessibleName("Chapter Inspector: Chapter 2 — Storm");
  await button(page, "Cancel").click();
  await expect(heading).toHaveAttribute("aria-expanded", "true");
  await heading.click();
  await expect(heading).toHaveAttribute("aria-expanded", "false");
  // The list only chooses.
  await chapterChooser(page).click();
  await words(page, "Storm").dblclick();
  await expect(inspector(page)).toHaveCount(0);
  await expect(chapterBox(page, "Storm")).not.toBeChecked();
  await words(page, "Home").dragTo(words(page, "Arrival"));
  await expectChapters(page, "Arrival", "Storm", "Home");
  await closeChapterList(page);
  await expectInFile(page, true);
});

test("a chapter has a menu, which changes no selection", async ({ page }) => {
  await view(page, "Scenes").click();
  const items = page.getByRole("menuitem");
  const heading = page.getByRole("button", { name: "Arrival (2)" });
  const said = (words: string) =>
    expect(page.getByRole("status").filter({ hasText: words })).toHaveCount(1);
  await page.getByRole("row", { name: "Ash", exact: true }).click({ position: { x: 4, y: 26 } });
  await heading.click({ button: "right" });
  await expect(items).toHaveText([
    "Chapter Inspector",
    "New linked idea…",
    "Link existing idea…",
    /^Colour/,
    "Move earlier",
    "Move later",
    "Move to…",
    "Delete…",
  ]);
  await expect(page.getByRole("menuitem", { name: "Move earlier" })).toBeDisabled();
  await expectAccessible(page);
  await expect(heading).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(heading).toBeFocused();
  await expect(page.getByRole("row", { name: "Ash", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  // With the keys, the focus stays with the chapter wherever it goes.
  await page.keyboard.press("Shift+F10");
  await expect(items.first()).toBeFocused();
  await page.keyboard.type("Move l");
  await page.keyboard.press("Enter");
  await said("Arrival moved: chapter 2 of 3.");
  await expect(heading).toBeFocused();
  await expectChapters(page, "Storm", "Arrival", "Home");
  await chooseInMenu(page, "Undo");
  await expectChapters(page, "Arrival", "Storm", "Home");
});

test("the chapters on the wheel have the same menu, also with the keys", async ({ page }) => {
  const bands = page.getByRole("toolbar", { name: "Chapters" });
  const storm = bands.getByRole("button", { name: "Storm, 1 scene" });
  // It has room for the pointer where its name is.
  await storm.locator("text").click({ button: "right" });
  await expect(page.getByRole("menu", { name: "Chapter" })).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(storm).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(bands.getByRole("button", { name: "Arrival, 2 scenes" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Move later" }).press("Enter");
  await expect(bands.getByRole("button", { name: "Arrival, 2 scenes" })).toBeFocused();
  await expectScenes(page, "Rose", "Ash", "Snow", "Fog");
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "Colour: No colour" }).press("Enter");
  await page.keyboard.press("Enter");
  await expect(bands.getByRole("button", { name: "Arrival, 2 scenes" })).toBeFocused();
});

test("the keys reach and choose chapters", async ({ page }) => {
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
});

test("a chapter is deleted without its scenes, and undo brings it back as it was", async ({
  page,
}) => {
  await chooseChapters(page, "Arrival");
  await view(page, "Scenes").click();
  await chooseForChapter(page, "Arrival", "Delete…");
  await expect(dialog(page)).toHaveAccessibleName("Delete “Arrival”?");
  const cancel = dialog(page).getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeFocused();
  await expect(cancel).toHaveAccessibleDescription(
    /^Its 2 scenes stay, with everything in them, and go to the end of “Unplaced”\. This removes its title and its colour\./,
  );
  await expect(dialog(page).getByRole("textbox")).toHaveCount(0);
  await expectAccessible(page);
  await cancel.click();
  await expect(button(page, "Menu of Arrival")).toBeFocused();
  await expectChapters(page, "Arrival", "Storm", "Home");
  await expectCan(page, "Undo", false);

  await chooseForChapter(page, "Arrival", "Delete…");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Storm (1)" })).toBeFocused();
  await expectChosen(page, "All");
  const unplaced = page.getByRole("region", { name: /^Unplaced \(/ }).getByRole("row");
  const expectUnplaced = async (...names: string[]) => {
    await expect(unplaced).toHaveCount(names.length);
    for (const [at, name] of names.entries()) {
      await expect(unplaced.nth(at)).toHaveAccessibleName(name);
    }
  };
  await expectUnplaced("Fog", "Ash", "Snow");

  await chooseInMenu(page, "Undo");
  await expectChapters(page, "Arrival", "Storm", "Home");
  await expectUnplaced("Fog");
  await expect(page.getByRole("region", { name: /^Arrival \(/ }).getByRole("row")).toHaveCount(2);
  await chooseInMenu(page, "Redo");
  await expectChapters(page, "Storm", "Home");
  await expectUnplaced("Fog", "Ash", "Snow");
  await expectAutosaved(page);
  await page.reload();
  await expectUnplaced("Fog", "Ash", "Snow");
});

test("a chapter without scenes goes the same way, and the last one stays", async ({ page }) => {
  await view(page, "Scenes").click();
  await chooseForChapter(page, "Home", "Delete…");
  await expect(dialog(page)).toContainText("This chapter has no scenes.");
  await dialog(page).getByRole("button", { name: "Delete chapter" }).click();
  await expectChapters(page, "Arrival", "Storm");
  await chooseForChapter(page, "Storm", "Delete…");
  await expect(dialog(page)).toContainText("Its only scene stays, with everything in it");
  await dialog(page).getByRole("button", { name: "Delete chapter" }).click();
  await expectChapters(page, "Arrival");
  await openChapterMenu(page, "Arrival");
  await expect(page.getByRole("menuitem", { name: "Delete…" })).toBeDisabled();
});

test("one without a title is named by where it is", async ({ page }) => {
  const story = example();
  const [arrival, storm] = story.chapters;
  await load(page, {
    ...story,
    chapters: [arrival, { ...storm, title: "", notes: "<p>Louder</p>" }],
    unplacedChapters: [{ ...storm, id: "cout", title: " " }],
    pictures: [
      {
        ...{ id: "pstorm", of: storm.id, name: "", source: "", shows: "", standsForScene: false },
        image: DOT,
      },
    ],
    scenes: story.scenes.filter(({ chapter }) => chapter !== "chome"),
  });
  await view(page, "Scenes").click();
  await button(page, "Menu of Untitled chapter").first().click();
  await page.getByRole("menuitem", { name: "Delete…" }).click();
  await expect(dialog(page)).toHaveAccessibleName("Delete the untitled chapter 2?");
  await expect(dialog(page)).toContainText(
    "This removes its title, its colour, its notes in the Jotter and its pictures.",
  );
  await page.keyboard.press("Escape");
  await button(page, "Menu of Untitled chapter").last().click();
  await page.getByRole("menuitem", { name: "Delete…" }).click();
  await expect(dialog(page)).toHaveAccessibleName("Delete the untitled unplaced chapter 1?");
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
    await view(page, "Scenes").tap();
    await button(page, "Menu of Spring").tap();
    await page.getByRole("menuitem", { name: "Move earlier" }).tap();
    await expectChapters(page, "Arrival", "Storm", "Home", "Spring", "The long winter");
    await holdFinger(page, page.getByRole("heading", { name: "Spring (0)" }));
    await page.getByRole("menuitem", { name: "Delete…" }).tap();
    await dialog(page).getByRole("button", { name: "Delete chapter" }).tap();
    await expectChapters(page, "Arrival", "Storm", "Home", "The long winter");
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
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
