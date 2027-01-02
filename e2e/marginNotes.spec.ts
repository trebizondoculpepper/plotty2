import { expect, test, type Locator, type Page } from "@playwright/test";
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
    importance: 2 as const,
    target: null,
    angle: null,
    chapter: "cball",
  };
  return {
    ...newStory("Cinderella"),
    chapters: [{ id: "cball", title: "The palace", color: null }],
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
const goToPassage = (page: Page, name: string) =>
  margin(page).getByRole("button", { name: `Go to passage, note ${name}`, exact: true });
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

  // As in every formatted text, each letter is kept at once, and Escape only closes.
  await page.keyboard.press("Tab");
  await words(page, "midnight").press("End");
  await page.keyboard.type("!");
  await page.keyboard.press("Escape");
  await expect(closed(page, 1)).toBeFocused();
  await expect(margin(page).getByRole("textbox")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await goToPassage(page, "1 “midnight”").press("Enter");
  await settled(page, "Précis");
  // The caret is before the passage.
  await page.keyboard.type("dark ");
  await expect(field(page, "Précis")).toHaveText("She runs from the ball at dark midnight.");
  await page.keyboard.press("Alt+Enter");
  await expect(words(page, "midnight")).toBeFocused();
  await expect(words(page, "midnight")).toHaveText("Asked Ann!");
  await expect(passage(page, "midnight")).toHaveAttribute("data-selected", "true");

  // The other occurrence of the words is no passage, and edits before it move it along.
  await expect(passage(page, "the clock")).toHaveCount(1);
  await closed(page, 2).press("Enter");
  await expect(words(page, "the clock")).toBeFocused();
  await expect(passage(page, "midnight")).toHaveAttribute("data-selected", "false");
  await goToPassage(page, "2 “the clock”").press("Enter");
  await expect(field(page, "Main text")).toBeFocused();
  await expectAutosaved(page);
  await page.reload();
  await expect(closed(page, 1)).toContainText("Asked Ann!");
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
  await expect(words(page, "ball")).toHaveText("Two");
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
  await expect(closed(page, 1)).toBeFocused();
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
  // At its number, below the text.
  const last = await field(page, "Main text").boundingBox();
  expect((await box(page, 0)).y).toBeGreaterThan((last?.y ?? 0) + (last?.height ?? 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expectAccessible(page);
  await margin(page).getByRole("button", { name: "Close the note on “twelve”" }).click();
  await passage(page, "twelve").click();
  await expect(words(page, "twelve")).toBeVisible();
  await expect.poll(isBetween).toBe(true);
});

test("a click on a highlight opens its note, however long the press takes", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await add(page, "Main text", "twelve", "Or eleven?");
  await margin(page).getByRole("button", { name: "Close the note on “twelve”" }).click();
  await expect(closed(page, 1)).toBeFocused();
  // As high as it can be and still be clicked, so that the format bar needs room.
  await passage(page, "twelve").evaluate((mark) => {
    window.scrollBy(0, mark.getBoundingClientRect().top);
    const isCovered = () => {
      const { x, y, width, height } = mark.getBoundingClientRect();
      return !mark.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    };
    while (isCovered() && window.scrollY > 0) window.scrollBy(0, -5);
  });
  const at = await passage(page, "twelve").boundingBox();
  if (!at) throw new Error("The passage isn’t on the page.");
  const top = () => page.evaluate(() => window.scrollY);
  const before = await top();
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await expect(field(page, "Main text")).toBeFocused();
  // As long as a slow hand takes.
  await page.waitForTimeout(300);
  expect(await top()).toBe(before);
  await page.mouse.up();
  await expect(words(page, "twelve")).toBeVisible();
  // The caret is in that word, and the line comes out from under the tools.
  await expect(field(page, "Main text")).toBeFocused();
  await expect.poll(top).toBeLessThan(before);
  await page.keyboard.type("x");
  await expect(passage(page, "twe")).toHaveText(/^tw?e?.*x.*e$/);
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
    await goToPassage(page, "1 “the clock”").click();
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
  await expect(same).toHaveText("Not even him?");
  await same.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Somebody did.");
  await inspector.getByRole("heading").first().click();
  await expect(words(page, "Nobody")).toHaveText("Somebody did.");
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
  await expect(words(page, "stairs")).toHaveText("All of it");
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

/** A long scene with six notes on the words of its third line. */
function crowded(): Story {
  const NAMES = ["One", "Two", "Three", "Four", "Five", "Six"];
  const lines = Array.from({ length: 80 }, (_, i) =>
    i === 2 ? `<p>${NAMES.join(" ")}</p>` : `<p>Night line ${i + 1} goes on.</p>`,
  );
  let story: Story = example();
  story = {
    ...story,
    scenes: story.scenes.map((scene, i) => (i === 0 ? { ...scene, text: lines.join("") } : scene)),
  };
  for (const name of NAMES) {
    const { text } = story.scenes[0];
    const noted = addNote(story, "sflight", "text", {
      words: name,
      highlighted: (id) => text.replace(name, `<mark data-n="${id}">${name}</mark>`),
    });
    if (!noted.ok) throw new Error(String(noted.problem));
    const ideas = noted.story.ideas.map((idea) =>
      idea.id === noted.thing.id ? { ...idea, text: `${name} is a long note. `.repeat(12) } : idea,
    );
    story = { ...noted.story, ideas };
  }
  return story;
}

const scrolled = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Scrolls until something is this far below the top of the window. */
async function bring(what: Locator, to: number) {
  await what.evaluate((element, y) => {
    window.dispatchEvent(new WheelEvent("wheel"));
    window.scrollBy({ top: element.getBoundingClientRect().top - y, behavior: "instant" });
  }, to);
  await expect.poll(async () => Math.round((await what.boundingBox())?.y ?? 0)).toBeCloseTo(to, -1);
}

test("opening, writing and closing a note leave the page where it is", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 700 });
  await open(page, crowded());
  await closed(page, 1).click();
  await expect(words(page, "One")).toBeFocused();
  // The passage is far above the window, and the note would jump up as the first one closes.
  await bring(closed(page, 5), 200);
  await expect(passage(page, "Five")).not.toBeInViewport();
  let before = await scrolled(page);
  await closed(page, 5).click();
  await expect(words(page, "Five")).toBeFocused();
  await expect(words(page, "Five")).toBeInViewport({ ratio: 1 });
  expect((await box(page, 4)).y).toBeCloseTo(200, -1);
  await expect(passage(page, "Five")).toHaveAttribute("data-selected", "true");
  await page.keyboard.type("More.");
  expect(await scrolled(page)).toBe(before);
  const [open5, next] = [await box(page, 4), await box(page, 5)];
  expect(next.y).toBeGreaterThanOrEqual(open5.y + open5.height);
  await expectAccessible(page);

  // It moves with the page, and closes without moving it.
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 60);
  await expect.poll(async () => Math.round((await box(page, 4)).y)).toBeCloseTo(140, -1);
  before = await scrolled(page);
  await margin(page).getByRole("button", { name: "Close the note on “Five”" }).press("Enter");
  await expect(closed(page, 5)).toBeFocused();
  expect(await scrolled(page)).toBe(before);

  // At the lower edge it is higher than its button, so that all of it can be seen.
  await bring(closed(page, 6), 640);
  before = await scrolled(page);
  // Playwright would first scroll all of it into sight.
  const { x } = await box(page, 5);
  await page.mouse.click(x + 40, 655);
  await expect(words(page, "Six")).toBeFocused();
  const last = await box(page, 5);
  expect(last.y + last.height).toBeLessThanOrEqual(700);
  await page.keyboard.press("Escape");
  await expect(closed(page, 6)).toBeFocused();
  expect(await scrolled(page)).toBe(before);

  // Only this goes to the words.
  await page.keyboard.press("Enter");
  await goToPassage(page, "6 “Six”").press("Enter");
  await expect(field(page, "Main text")).toBeFocused();
  await expect(passage(page, "Six")).toBeInViewport();
  await expect(words(page, "Six")).toHaveCount(1);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

  test("a note opens at its number, and the page stays where it is", async ({ page }) => {
    await open(page, crowded());
    // The whole note fits below its number, also when its buttons take three rows in large letters.
    await page.setViewportSize({ width: 320, height: 1000 });
    await closed(page, 1).tap();
    // Below the bars, whatever the size of the letters.
    const line = field(page, "Main text").getByText("Night line 78 goes on.");
    await bring(line, 230);
    const before = await scrolled(page);
    const top = (await line.boundingBox())?.y ?? NaN;
    await closed(page, 5).tap();
    await expect(words(page, "Five")).toBeFocused();
    await expect(words(page, "Five")).toBeInViewport({ ratio: 1 });
    expect((await line.boundingBox())?.y).toBeCloseTo(top, 0);
    expect(await scrolled(page)).toBe(before);
    await expectAccessible(page);
    await margin(page).getByRole("button", { name: "Close the note on “Five”" }).tap();
    await expect(closed(page, 5)).toBeFocused();
    expect((await line.boundingBox())?.y).toBeCloseTo(top, 0);
    await closed(page, 5).tap();
    await goToPassage(page, "5 “Five”").tap();
    await expect(passage(page, "Five")).toBeInViewport();
    await expect(field(page, "Main text")).toBeFocused();
    // The note comes along, between that line and the next.
    const lines = field(page, "Main text").locator("p");
    await expect
      .poll(async () => {
        const [line3, line4] = [await lines.nth(2).boundingBox(), await lines.nth(3).boundingBox()];
        const note = await box(page, 4);
        if (!line3 || !line4) return false;
        return note.y >= line3.y + line3.height && note.y + note.height <= line4.y;
      })
      .toBe(true);
  });

  test("a note closes at the very end of the page, which stays where it is", async ({ page }) => {
    await open(page, crowded());
    await closed(page, 5).tap();
    await expect(words(page, "Five")).toBeFocused();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const line = field(page, "Main text", "The search");
    const top = (await line.boundingBox())?.y ?? NaN;
    await page.keyboard.press("Escape");
    await expect(closed(page, 5)).toBeFocused();
    expect((await line.boundingBox())?.y).toBeCloseTo(top, 0);
    // The room goes with the next view.
    await page.getByRole("tab", { name: "Ideas" }).tap();
    expect(await page.evaluate(() => document.body.style.minHeight)).toBe("");
  });

  test("a note closes at its passage when its button is out of the window", async ({ page }) => {
    await open(page, crowded());
    await bring(passage(page, "Five"), 300);
    await expect(closed(page, 5)).not.toBeInViewport();
    await passage(page, "Five").tap();
    await expect(words(page, "Five")).toBeVisible();
    await words(page, "Five").focus();
    // Below the room of the format tools, which come with the focus.
    await bring(passage(page, "Five"), 530);
    const before = await scrolled(page);
    await page.keyboard.press("Escape");
    await expect(words(page, "Five")).toBeHidden();
    await expect(field(page, "Main text")).toBeFocused();
    await expect(passage(page, "Five")).toBeInViewport();
    expect(await scrolled(page)).toBe(before);
  });

  test("the field shows also below a passage that is longer than the window", async ({ page }) => {
    const story = example();
    const passageWords = "A long passage goes on. ".repeat(60).trim();
    const scenes = story.scenes.map((scene, i) =>
      i === 0 ? { ...scene, text: `<p>${passageWords}</p>` } : scene,
    );
    const noted = addNote({ ...story, scenes }, "sflight", "text", {
      words: passageWords,
      highlighted: (id) => `<p><mark data-n="${id}">${passageWords}</mark></p>`,
    });
    if (!noted.ok) throw new Error(String(noted.problem));
    await open(page, noted.story);
    await bring(closed(page, 1), 300);
    const before = await scrolled(page);
    await closed(page, 1).tap();
    const note = margin(page).getByRole("textbox", { name: /^Note on/ });
    await expect(note).toBeFocused();
    await expect(note).toBeInViewport({ ratio: 1 });
    const close = margin(page).getByRole("button", { name: /^Close the note/ });
    await expect(close).toBeInViewport({ ratio: 1 });
    expect(await scrolled(page)).toBe(before);

    // Beside the text it opens at the top of the page, where nothing could bring its buttons back.
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1300, height: 500 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await closed(page, 1).click();
    await expect(note).toBeInViewport({ ratio: 1 });
    await expect(close).toBeInViewport({ ratio: 1 });
  });

  test("a note that closes in the scene before moves nothing in this one", async ({ page }) => {
    const story = crowded();
    const text = Array.from({ length: 60 }, (_, i) => `<p>Day line ${i + 1} goes on.</p>`).join("");
    const scenes = story.scenes.map((scene, i) => (i === 1 ? { ...scene, text } : scene));
    const noted = addNote({ ...story, scenes }, "ssearch", "text", {
      words: "Day line 60",
      highlighted: (id) => text.replace("Day line 60", `<mark data-n="${id}">Day line 60</mark>`),
    });
    if (!noted.ok) throw new Error(String(noted.problem));
    await open(page, noted.story);
    await closed(page, 5).tap();
    await expect(words(page, "Five")).toBeFocused();
    const next = book(page).getByRole("list", { name: "Notes on The search" });
    const opener = next.getByRole("button", { name: /^Note 1 on/ });
    await bring(opener, 400);
    const line = field(page, "Main text", "The search").getByText("Day line 58 goes on.");
    const top = (await line.boundingBox())?.y ?? NaN;
    await opener.tap();
    const note = next.getByRole("textbox", { name: "Note on “Day line 60”" });
    await expect(note).toBeFocused();
    await expect(note).toBeInViewport({ ratio: 1 });
    expect((await line.boundingBox())?.y).toBeCloseTo(top, 0);

    // Also when it closes by itself, while its scene is far above.
    await closed(page, 5).dispatchEvent("click");
    await expect(words(page, "Five")).toBeFocused();
    await bring(opener, 400);
    const later = (await line.boundingBox())?.y ?? NaN;
    await page.keyboard.press("Escape");
    await expect(closed(page, 5)).toBeFocused();
    expect((await line.boundingBox())?.y).toBeCloseTo(later, 0);
  });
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
