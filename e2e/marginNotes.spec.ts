import { expect, test, type Page } from "@playwright/test";
import { addNote } from "../src/model/passages.ts";
import { newStory, type Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, openKept, undoAll } from "./open.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { expectAutosaved } from "./autosaved.ts";
import { expectSaid } from "./byName.ts";

const PRECIS = "<p>She runs from the ball at midnight.</p>";
const TEXT =
  "<p>The clock struck twelve. She ran, and the clock went on.</p><p>Nobody saw the shoe on the stairs.</p>";

function example(): Story {
  const rest = {
    prompt: "",
    notes: "",
    tags: [],
    color: null,
    stamps: [],
    importance: 2 as const,
    target: null,
    angle: null,
    chapter: "cball",
  };
  return {
    ...newStory("Cinderella"),
    chapters: [{ id: "cball", title: "The palace", color: null, notes: "" }],
    scenes: [
      { ...rest, id: "sflight", title: "The flight", precis: PRECIS, text: TEXT },
      { ...rest, id: "ssearch", title: "The search", precis: "", text: "<p>He looks.</p>" },
    ],
  };
}

type Field = "Précis" | "Main text";
const book = (page: Page) => page.getByRole("article", { name: "The story" });
const field = (page: Page, name: Field, scene = "The flight") =>
  book(page).getByRole("textbox", { name: `${name} of ${scene}`, exact: true });
const margin = (page: Page) => book(page).getByRole("list", { name: "Notes on The flight" });
const words = (page: Page, passage: string) =>
  margin(page).getByRole("textbox", { name: `Note on “${passage}”` });
const closed = (page: Page, number: number) =>
  margin(page).getByRole("button", { name: new RegExp(`^Note ${number} on`) });
const passage = (page: Page, text: string) => book(page).locator("[data-note]", { hasText: text });
const numbers = (page: Page) =>
  book(page)
    .locator("sup[data-number]")
    .evaluateAll((all) => all.map((each) => each.getAttribute("data-number")).join(" "));

async function open(page: Page, story = example()) {
  await openKept(page, story);
  await page.getByRole("tab", { name: "Text" }).click();
}

/** A field that gets the focus puts its selection back a moment later. No hand is faster. */
async function settled(page: Page, where: Field) {
  await expect(field(page, where)).toBeFocused();
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 60)));
}

/** Selects words in a text, as dragging over them does. */
async function select(page: Page, where: Field, text: string) {
  await field(page, where).focus();
  await settled(page, where);
  await field(page, where).evaluate((element, wanted) => {
    const all = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = all.nextNode(); node; node = all.nextNode()) {
      const at = node.textContent?.indexOf(wanted) ?? -1;
      if (at < 0) continue;
      getSelection()?.setBaseAndExtent(node, at, node, at + wanted.length);
      return;
    }
    throw new Error(`No “${wanted}”`);
  }, text);
  await expect(page.getByRole("toolbar", { name: `Format of ${where}` })).toContainText(
    `${text.split(" ").length} selected`,
  );
}

/** Adds a note from the tools, and leaves the focus in it. */
async function add(page: Page, where: Field, text: string, note: string) {
  await select(page, where, text);
  const tools = page.getByRole("toolbar", { name: `Format of ${where} of The flight` });
  await tools.getByRole("button", { name: "+ Add note" }).press("Enter");
  await expect(words(page, text)).toBeFocused();
  await page.keyboard.type(note);
}

const box = async (page: Page, i: number) => {
  const found = await margin(page).locator(":scope > li").nth(i).boundingBox();
  if (!found) throw new Error("The note doesn't show");
  return found;
};

test("a note in the margin is written, left and found again with the keys", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 800 });
  await open(page);
  await add(page, "Main text", "the clock", "See https://example.com/clocks");
  await field(page, "Précis").focus();
  await settled(page, "Précis");
  for (let step = 0; step < "She runs from the ball at midnight".length; step++) {
    const isBefore = step < "She runs from the ball at ".length;
    // oxlint-disable-next-line no-await-in-loop -- one key after another
    await page.keyboard.press(isBefore ? "ArrowRight" : "Shift+ArrowRight");
  }
  await settled(page, "Précis");
  await page
    .getByRole("toolbar", { name: "Format of Précis of The flight" })
    .getByRole("button", { name: "+ Add note" })
    .press("Enter");
  await expect(words(page, "midnight")).toBeFocused();
  await page.keyboard.type("Asked Ann");
  await expect.poll(() => numbers(page)).toBe("1 2");
  await expect(margin(page).getByRole("link")).toHaveText(["example.com/clocks"]);

  // As in every field, Escape brings back what was there, and then closes.
  await page.keyboard.press("Tab");
  await words(page, "midnight").press("End");
  await page.keyboard.type("!!!");
  await page.keyboard.press("Escape");
  await expect(words(page, "midnight")).toHaveValue("Asked Ann");
  await page.keyboard.press("Escape");
  await expect(field(page, "Précis")).toBeFocused();
  await expect(margin(page).getByRole("textbox")).toHaveCount(0);
  await settled(page, "Précis");
  // The caret is before the passage.
  await page.keyboard.type("dark ");
  await expect(field(page, "Précis")).toHaveText("She runs from the ball at dark midnight.");
  await page.keyboard.press("Alt+Enter");
  await expect(words(page, "midnight")).toBeFocused();
  await expect(words(page, "midnight")).toHaveValue("Asked Ann");
  await expect(passage(page, "midnight")).toHaveAttribute("data-selected", "true");

  // The other occurrence of the words is no passage, and edits before it move it along.
  await expect(passage(page, "the clock")).toHaveCount(1);
  await closed(page, 2).press("Enter");
  await expect(words(page, "the clock")).toBeFocused();
  await expect(passage(page, "midnight")).toHaveAttribute("data-selected", "false");
  await margin(page).getByRole("button", { name: "2 “the clock”" }).press("Enter");
  await expect(field(page, "Main text")).toBeFocused();
  await expectAutosaved(page);
  await page.reload();
  await expect(closed(page, 1)).toContainText("Asked Ann");
  await expect(closed(page, 2)).toContainText("See https://example.com/clocks");
  await expectAccessible(page);
});

test("notes stand beside their passages without lying over each other", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await open(page);
  await add(page, "Précis", "She runs", "One ".repeat(40));
  await add(page, "Précis", "ball", "Two");
  await add(page, "Précis", "midnight", "Three");
  await add(page, "Main text", "shoe", "Four");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  const text = await field(page, "Main text").boundingBox();
  const boxes = await Promise.all([0, 1, 2, 3].map((i) => box(page, i)));
  for (const [i, { x, y }] of boxes.entries()) {
    expect(x).toBeGreaterThan((text?.x ?? 0) + (text?.width ?? 0));
    if (i > 0) expect(y).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height);
  }
  const first = await passage(page, "She runs").boundingBox();
  expect(Math.abs((first?.y ?? 0) - boxes[0].y)).toBeLessThan(12);
  expect(boxes[3].x + boxes[3].width).toBeLessThanOrEqual(1300);

  // Opening one makes room for it, and a click in the text finds its note.
  await passage(page, "ball").click();
  await expect(field(page, "Précis")).toBeFocused();
  await expect(words(page, "ball")).toHaveValue("Two");
  const [second, third] = [await box(page, 1), await box(page, 2)];
  expect(third.y).toBeGreaterThanOrEqual(second.y + second.height);
});

test("a tall note doesn't cover the notes of the next scene", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  const noted = addNote(example(), "ssearch", "text", {
    words: "looks",
    highlighted: (idea) => `<p>He <mark data-n="${idea}">looks</mark>.</p>`,
  });
  if (!noted.ok) throw new Error(String(noted.problem));
  await open(page, noted.story);
  await add(page, "Main text", "stairs", "https://example.com/a\n".repeat(20));
  const next = page.getByRole("list", { name: "Notes on The search" }).locator(":scope > li");
  const above = await box(page, 0);
  await expect
    .poll(async () => ((await next.boundingBox())?.y ?? 0) >= above.y + above.height)
    .toBe(true);
});

test("in a narrow window the number is a button, and the note opens below its paragraph", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  // The bar slides in as soon as the page scrolls up, over what is above it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await add(page, "Main text", "twelve", "Or eleven?");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(field(page, "Main text")).toBeFocused();
  await expect(closed(page, 1)).toHaveText(/^Note 1 on “twelve”:/);
  await expect(margin(page).getByText("Or eleven?")).toBeHidden();
  await closed(page, 1).click();
  await expect(words(page, "twelve")).toBeFocused();
  const isBetween = async () => {
    const paragraphs = field(page, "Main text").locator("p");
    const before = await paragraphs.nth(0).boundingBox();
    const after = await paragraphs.nth(1).boundingBox();
    if (!before || !after) return false;
    const note = await box(page, 0);
    return note.y >= before.y + before.height && note.y + note.height <= after.y;
  };
  await expect.poll(isBetween).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expectAccessible(page);
  await margin(page).getByRole("button", { name: "Close the note on “twelve”" }).click();
  await passage(page, "twelve").click();
  await expect(words(page, "twelve")).toBeVisible();
  await expect.poll(isBetween).toBe(true);
});

test("a source asks to be checked after each change of its words", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await open(page);
  await add(page, "Main text", "the clock", "Grimm");
  const source = margin(page).getByRole("checkbox", { name: "This is a source" });
  await expect(source).not.toBeChecked();
  await source.press("Space");
  await expect(source).toBeChecked();
  const change = async (letters: string) => {
    await margin(page).getByRole("button", { name: "1 “the clock”" }).click();
    await settled(page, "Main text");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.type(letters);
  };
  const flag = margin(page).getByText("The passage was changed.");
  await expect(flag).toHaveCount(0);
  await change("x");
  await expect(flag).toBeVisible();
  await expect(margin(page).getByRole("definition")).toHaveText(["“the clock”", "“thxe clock”"]);
  await expectAccessible(page);
  await margin(page).getByRole("button", { name: "Mark checked" }).press("Enter");
  await expectSaid(page, "Checked.");
  await expect(flag).toHaveCount(0);
  await expect(source).toBeFocused();
  await expectAutosaved(page);
  await page.reload();
  await expect(closed(page, 1)).not.toContainText("Check the source");
  await closed(page, 1).click();
  await expect(source).toBeChecked();
  await change("y");
  await expect(margin(page).getByRole("definition")).toHaveText(["“the clock”", "“thyxe clock”"]);
  await margin(page).getByRole("button", { name: "Close the note" }).click();
  await expect(closed(page, 1)).toContainText("Check the source");
});

test("a note is the same in the Scene Inspector, and Undo takes back each step", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1500, height: 900 });
  await open(page);
  await add(page, "Main text", "Nobody", "Not even him?");
  await field(page, "Main text", "The search").click();
  await book(page).getByRole("button", { name: "Scene Inspector, The flight" }).focus();
  await page.keyboard.press("Enter");
  const inspector = page.getByRole("region", { name: "Scene Inspector" });
  if (!(await inspector.getByRole("region", { name: "Notes" }).isVisible()))
    await inspector.getByRole("button", { name: "Notes (1)" }).click();
  const same = inspector.getByRole("textbox", { name: "Note on “Nobody”" });
  await expect(same).toHaveValue("Not even him?");
  await same.fill("Somebody did.");
  await inspector.getByRole("heading").first().click();
  await expect(words(page, "Nobody")).toHaveValue("Somebody did.");
  await page.getByRole("button", { name: "Close Scene Inspector" }).click();

  // Changes that follow each other sooner are one step.
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 1100)));
  await margin(page).getByRole("button", { name: "Delete the note on “Nobody”" }).press("Enter");
  await expect(margin(page)).toHaveCount(0);
  await expect(passage(page, "Nobody")).toHaveCount(0);
  await expect(field(page, "Main text")).toContainText("Nobody saw");
  await expect(field(page, "Main text")).toBeFocused();
  await chooseInMenu(page, "Undo");
  await expect(closed(page, 1).or(words(page, "Nobody"))).toBeVisible();
  await undoAll(page);
  await expect(margin(page)).toHaveCount(0);
  await expect(field(page, "Main text").locator("mark")).toHaveCount(0);
});

test("a note whose passage is gone says so, and is attached again", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await open(page);
  await add(page, "Précis", "She runs from the ball at midnight.", "All of it");
  await field(page, "Précis").focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  // It stays while it is written in, and goes when it is empty.
  await expect(field(page, "Précis")).toBeFocused();
  await expect(margin(page)).toContainText("passage gone");
  await margin(page)
    .getByRole("button", { name: /^Re-attach/ })
    .click();
  await expect(field(page, "Précis")).toHaveCount(0);
  await expect(margin(page)).toContainText("Highlight some text first");
  await select(page, "Main text", "stairs");
  await margin(page)
    .getByRole("button", { name: /^Re-attach/ })
    .press("Enter");
  await expect(words(page, "stairs")).toHaveValue("All of it");
  await expect(passage(page, "stairs")).toHaveCount(1);
});

test("in a narrow window a note without a passage covers nothing of the next scene", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await add(page, "Précis", "She runs from the ball at midnight.", "All of it. ".repeat(20));
  await field(page, "Précis").focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await expect(margin(page)).toContainText("passage gone");
  const next = book(page).getByRole("heading", { name: "The search", exact: true });
  await expect
    .poll(async () => {
      const note = await box(page, 0);
      return ((await next.boundingBox())?.y ?? 0) >= note.y + note.height;
    })
    .toBe(true);
});

test("the margin can be read in every skin", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await open(page);
  await add(page, "Précis", "midnight", "Asked Ann");
  await add(page, "Main text", "twelve", "Or eleven? See https://example.com");
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await choose(page, skin);
      await expect(closed(page, 1)).toBeVisible();
      await expectAccessible(page);
    });
  }
});
