import { expect, test, type Page } from "@playwright/test";
import { addNote } from "../src/model/passages.ts";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { expectCan, openKept, undoAll } from "./open.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { chooseInText, textGear, textOptions } from "./textOptions.ts";

const LINES = Array.from({ length: 40 }, (_, i) => `<p>Night line ${i + 1} goes on.</p>`).join("");

const plain = (id: string, words: Partial<Scene>): Scene => ({
  id,
  chapter: null,
  title: "",
  prompt: "",
  precis: "",
  text: "",
  notes: "",
  tags: [],
  color: null,
  stamps: [],
  importance: 2,
  target: null,
  angle: null,
  ...words,
});

function example(): Story {
  const story: Story = {
    ...newStory("Cinder"),
    chapters: ["Ball", "Road"].map((title) => ({
      ...{ id: `c${title}`, title, color: null, notes: "" },
    })),
    scenes: [
      plain("flight", {
        ...{ chapter: "cBall", title: "The flight", precis: "<p>She runs at midnight.</p>" },
        text: "<p>The clock struck twelve.</p>",
      }),
      plain("stairs", {
        ...{ chapter: "cBall", title: "The stairs", precis: "<p>The shoe stays.</p>" },
        text: LINES,
      }),
      plain("search", { chapter: "cRoad", title: "The search", text: "<p>He looks.</p>" }),
    ],
  };
  const highlighted = (html: string, words: string) => (id: string) =>
    html.replace(words, `<mark data-n="${id}">${words}</mark>`);
  const onText = addNote(story, "flight", "text", {
    words: "clock",
    highlighted: highlighted(story.scenes[0].text, "clock"),
  });
  if (!onText.ok) throw new Error(String(onText.problem));
  const onPrecis = addNote(onText.story, "flight", "precis", {
    words: "midnight",
    highlighted: highlighted(story.scenes[0].precis, "midnight"),
  });
  if (!onPrecis.ok) throw new Error(String(onPrecis.problem));
  return onPrecis.story;
}

const book = (page: Page) => page.getByRole("article", { name: "The story" });
const notes = (page: Page) => book(page).getByRole("list", { name: "Notes on The flight" });
const precis = (page: Page) => book(page).getByRole("textbox", { name: /^Précis of / });
const highlights = (page: Page) => book(page).locator("[data-note]");
const main = (page: Page, name: string) =>
  book(page).getByRole("textbox", { name: `Main text of ${name}`, exact: true });

async function open(page: Page, width = 1300) {
  await page.setViewportSize({ width, height: 800 });
  await openKept(page, example());
  await page.getByRole("tab", { name: "Text", exact: true }).click();
  await expect(highlights(page)).toHaveCount(2);
}

test("the précis and the notes go and come back, each by itself", async ({ page }) => {
  await open(page);
  await expect(textGear(page)).toHaveAccessibleDescription(
    "Précis: On. Margin notes: On. Prose only: Off",
  );
  await chooseInText(page, "Show précis");
  await expect(precis(page)).toHaveCount(0);
  // A note on the précis would stand beside nothing.
  await expect(notes(page).getByRole("listitem")).toHaveCount(1);
  await expect(highlights(page)).toHaveText(["clock"]);
  await chooseInText(page, "Show précis");
  await expect(precis(page)).toHaveCount(2);
  await expect(notes(page).getByRole("listitem")).toHaveCount(2);

  await chooseInText(page, "Show margin notes");
  await expect(notes(page)).toHaveCount(0);
  await expect(highlights(page)).toHaveCount(0);
  await expect(precis(page)).toHaveCount(2);
  await expectCan(page, "Undo", false);
});

test("Prose only leaves the text and the chapters, and gives back what showed before", async ({
  page,
}) => {
  await open(page);
  await chooseInText(page, "Show margin notes");
  await chooseInText(page, "Prose only");
  await expect(textGear(page)).toHaveAccessibleDescription("Prose only: On");
  await expect(precis(page)).toHaveCount(0);
  await expect(notes(page)).toHaveCount(0);
  await expect(book(page).getByRole("heading", { level: 2 })).toHaveText(["Ball", "Road"]);
  // A screen reader still finds each scene, and the eye only a mark between two of them.
  await expect(book(page).getByRole("heading", { level: 3 })).toHaveCount(3);
  await expect(
    book(page).getByRole("heading", { level: 3, name: "The stairs", exact: true }),
  ).toBeAttached();
  await expect(book(page).getByText("* * *")).toHaveCount(1);
  await expect(book(page).getByRole("button", { name: /^Scene Inspector/ })).toHaveCount(0);

  // It stays so for the next visit. The two other choices wait, as they were.
  await page.reload();
  await expect(book(page).getByText("* * *")).toHaveCount(1);
  await textGear(page).click();
  const choice = (name: string) => textOptions(page).getByRole("switch", { name });
  await expect(choice("Prose only")).toBeFocused();
  await expect(choice("Show précis")).toBeDisabled();
  await expect(choice("Show précis")).toBeChecked();
  await expect(choice("Show margin notes")).not.toBeChecked();
  await choice("Prose only").press("Space");
  await expect(choice("Show précis")).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(textGear(page)).toBeFocused();
  await expect(precis(page)).toHaveCount(2);
  await expect(notes(page)).toHaveCount(0);
});

for (const name of ["Show précis", "Prose only"]) {
  test(`what was written in a précis can be undone there after ${name}`, async ({ page }) => {
    await open(page);
    const first = precis(page).first();
    await first.click();
    await page.keyboard.type("Quickly. ");
    await expect(first).toContainText("Quickly.");
    await chooseInText(page, name);
    await expect(precis(page)).toHaveCount(0);
    await chooseInText(page, name);
    await first.focus();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(first).not.toContainText("Quickly.");
    await expect(first).toContainText("She runs at midnight.");
  });
}

test("writing while the notes are hidden loses none of them", async ({ page }) => {
  await open(page);
  await chooseInText(page, "Prose only");
  await main(page, "The flight").click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.type(" Late.");
  await expect(main(page, "The flight")).toHaveText("The clock struck twelve. Late.");
  await chooseInText(page, "Prose only");
  await expect(notes(page).getByRole("listitem")).toHaveCount(2);
  await expect(highlights(page).filter({ hasText: "clock" })).toHaveCount(1);
  await undoAll(page);
  await expect(main(page, "The flight")).toHaveText("The clock struck twelve.");
});

test("a note that is added while they are hidden shows until it is closed", async ({ page }) => {
  await open(page);
  await chooseInText(page, "Show margin notes");
  await main(page, "The search").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page
    .getByRole("toolbar", { name: "Format of Main text of The search" })
    .getByRole("button", { name: "+ Add note" })
    .click();
  const field = book(page).getByRole("textbox", { name: "Note on “He looks.”" });
  await expect(field).toBeFocused();
  await page.keyboard.type("Where?");
  await expect(highlights(page)).toHaveText(["He looks."]);
  await button(page, "Close the note on “He looks.”").click();
  await expect(field).toHaveCount(0);
  await expect(highlights(page)).toHaveCount(0);
  await expect(main(page, "The search")).toBeFocused();
  // Brings the bar.
  await page.mouse.wheel(0, -100);
  await chooseInText(page, "Show margin notes");
  await expect(book(page).getByRole("button", { name: /Where\?/ })).toBeVisible();
});

for (const width of [1300, 320])
  test(`the line that is read stays where it is at ${width} pixels`, async ({ page }) => {
    await open(page, width);
    const line = book(page).getByText("Night line 20 goes on.");
    await page.mouse.move(150, 400);
    await line.evaluate((element) => {
      window.dispatchEvent(new WheelEvent("wheel"));
      window.scrollBy(0, element.getBoundingClientRect().top - 220);
    });
    // Back up a little, which brings the bar.
    await page.mouse.wheel(0, -30);
    const top = async () => (await line.boundingBox())?.y ?? NaN;
    await expect.poll(top).toBeGreaterThan(240);
    const bar = page.locator("[data-away]");
    await expect(bar).toHaveAttribute("data-away", "false");
    // While it slides out from under the top, Playwright would scroll the page to click in it.
    await bar.evaluate(async (element) => {
      await Promise.all(element.getAnimations().map(({ finished }) => finished));
    });
    const before = await top();
    for (const name of ["Prose only", "Prose only", "Show précis", "Show margin notes"]) {
      await chooseInText(page, name);
      await expect
        .poll(async () => Math.abs((await top()) - before), { message: name })
        .toBeLessThan(3);
    }
  });

test("everything fits at 320 pixels, and a tap turns a switch", async ({ page }) => {
  await open(page, 320);
  await textGear(page).click();
  await expectAccessible(page);
  await textOptions(page).getByText("Prose only", { exact: true }).click();
  await expectAccessible(page);
  await button(page, "Close Text settings").click();
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("Prose only can be read in every skin", async ({ page }) => {
  await open(page);
  await chooseInText(page, "Prose only");
  for (const skin of SKIN_NAMES) {
    await choose(page, skin);
    await expectAccessible(page);
  }
});
