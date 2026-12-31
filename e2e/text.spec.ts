import { chooseChapters } from "./chapterBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, openBlank, openKept } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const book = (page: Page) => page.getByRole("article", { name: "The story" });
const tab = (page: Page, name: string) => page.getByRole("tab", { name });
const bar = (page: Page) => page.getByText(/^Total /);
const topOf = async (page: Page, words: string) =>
  Math.round((await book(page).getByText(words).boundingBox())?.y ?? NaN);

const scene = (title: string, inChapter: string | null, words: Partial<Scene> = {}): Scene => ({
  id: `s${title.toLowerCase()}`,
  chapter: inChapter,
  title,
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

const LINES = Array.from({ length: 40 }, (_, i) => `<p>Night line ${i + 1} goes on.</p>`).join("");

function example(): Story {
  return {
    ...newStory("Cinder"),
    chapters: ["Arrival", "Storm", "Home"].map((title) => ({
      id: `c${title.toLowerCase()}`,
      color: null,
      title,
      notes: "",
    })),
    scenes: [
      scene("Ash", "carrival", { text: "<p>She sweeps the <b>ash</b>.</p><p>It snows.</p>" }),
      scene("Snow", "carrival", { precis: "<p>A letter comes.</p>" }),
      scene("Blank", "carrival"),
      scene("Rose", "carrival", { text: LINES }),
      scene("Rain", "cstorm", { text: "<p>Rain on the road.</p>" }),
      scene("Fog", null, { text: "<p>Nowhere yet.</p>" }),
    ],
  };
}

async function open(page: Page, story = example()) {
  await openKept(page, story);
  await expect(page).toHaveTitle("Plotty: Cinder");
}

const draft = (page: Page, name: string) =>
  book(page).getByRole("textbox", { name: `Main text of ${name}`, exact: true });
const inspector = (page: Page, name: string) => button(page, `Scene Inspector, ${name}`);
const tools = (page: Page, name: string) =>
  page.getByRole("toolbar", { name: `Format of Main text of ${name}`, exact: true });

test("chapters and scenes follow each other on one page, also those without a word", async ({
  page,
}) => {
  await open(page);
  await tab(page, "Text").click();
  await expect(book(page).getByRole("heading", { level: 2 })).toHaveText([
    "Arrival",
    "Storm",
    "Home",
  ]);
  await expect(book(page).getByRole("heading", { level: 3 })).toHaveText([
    "Ash",
    "Snow",
    "Blank",
    "Rose",
    "Rain",
  ]);
  await expect(draft(page, "Ash")).toContainText("She sweeps the ash.");
  // A précis is no draft, and an empty draft says what it is for.
  await expect(book(page).getByRole("heading", { level: 4 })).toHaveText(["Précis"]);
  await expect(book(page).locator("[data-precis]")).toContainText("A letter comes.");
  await expect(draft(page, "Snow")).not.toContainText("A letter comes.");
  await expect(draft(page, "Snow").locator("[data-placeholder]")).toHaveAttribute(
    "data-placeholder",
    "Write this scene here...",
  );
  await expect(book(page)).not.toContainText("Nowhere yet.");
  await expect(book(page)).toContainText("No scenes yet.");
  await expect(bar(page)).toHaveText("Total 210 words");
  await expect(page.getByText("1 unplaced scene isn’t part of it")).toBeVisible();
  await expectAccessible(page);
  await chooseChapters(page, "Storm");
  await expect(book(page).getByRole("heading", { level: 2 })).toHaveText(["Storm"]);
  await expect(bar(page)).toHaveText("Total 4 words");
});

test("a scene is written on the page, is kept, and can be undone", async ({ page }) => {
  await open(page);
  await tab(page, "Text").click();
  await draft(page, "Snow").click();
  await expect(draft(page, "Snow")).toBeFocused();
  await page.keyboard.type("She opens it.");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.type("Nothing.");
  await expect(draft(page, "Snow").locator("p")).toHaveText(["She opens it.", "Nothing."]);
  await expect(draft(page, "Snow").locator("strong, b")).toHaveText("Nothing.");
  await expect(tools(page, "Snow").getByRole("button", { name: "Bold" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(bar(page)).toHaveText("Total 214 words");
  // Writing can scroll the page so far that a button above it is half out of sight, which counts as
  // too small. It is whole again as soon as the page scrolls, so no author has a small button.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expectAccessible(page);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(draft(page, "Snow")).not.toContainText("Nothing.");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(draft(page, "Snow")).toContainText("Nothing.");

  // The Scene Inspector has the same words, and what is written there comes here.
  await inspector(page, "Snow").click();
  const writing = page.getByRole("textbox", { name: "Main text", exact: true });
  await expect(writing).toHaveText("She opens it.Nothing.");
  // Changes that follow quickly would be undone together.
  await page.waitForTimeout(800);
  await writing.fill("It is blank.");
  await expect(draft(page, "Snow")).toHaveText("It is blank.");
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "Undo");
  await expect(draft(page, "Snow")).toContainText("Nothing.");
  await expect(book(page).locator("[data-precis]")).toContainText("A letter comes.");

  await page.reload();
  await tab(page, "Text").click();
  await expect(draft(page, "Snow")).toHaveText("She opens it.Nothing.");
});

test("nothing that is typed, pasted, selected or deleted leaves its scene", async ({ page }) => {
  await open(page);
  await tab(page, "Text").click();
  const headings = ["Arrival", "Ash", "Snow", "Précis", "Blank", "Rose", "Storm", "Rain", "Home"];
  const others = async () => {
    await expect(book(page).getByRole("heading")).toHaveText(headings);
    await expect(book(page).locator("[data-precis]")).toContainText("A letter comes.");
    await expect(draft(page, "Ash")).toHaveText("She sweeps the ash.It snows.");
    await expect(draft(page, "Rose").locator("p")).toHaveCount(40);
  };
  await draft(page, "Blank").click();
  for (const key of ["Backspace", "Delete", "ArrowUp", "Backspace", "ArrowDown", "Delete"]) {
    await page.keyboard.press(key);
  }
  await others();
  await page.keyboard.type("Here.");
  await draft(page, "Blank").evaluate((field) => {
    const data = new DataTransfer();
    data.setData("text/html", "<h1>Big</h1><p>One <b>two</b></p>");
    field.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
  });
  await expect(draft(page, "Blank")).toContainText("Big");
  await others();
  // All of it is all of this scene.
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await expect(draft(page, "Blank")).toHaveText("");
  await others();
  // Marking from a heading over the drafts is for copying.
  const from = await book(page).getByRole("heading", { name: "Ash" }).boundingBox();
  const to = await draft(page, "Blank").boundingBox();
  if (!from || !to) throw new Error("Not on the page");
  await page.mouse.move(from.x + 2, from.y + 4);
  await page.mouse.down();
  await page.mouse.move(to.x + 40, to.y + 10, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.press("Backspace");
  await page.keyboard.type("x");
  await others();
  await expect(draft(page, "Blank")).toHaveText("");
});

test("the format tools come right before the field, and cover neither the caret nor the page's end", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  // The bar slides in as the page scrolls up, over what is above it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  await tab(page, "Text").click();
  await expect(tools(page, "Rose")).toHaveCount(0);
  await draft(page, "Rose").focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type(" The end.");
  await expect(draft(page, "Rose").getByText("The end.")).toBeInViewport();
  const edges = () =>
    page.evaluate(() => {
      const caret = getSelection()?.getRangeAt(0).getBoundingClientRect();
      const tool = document.querySelector("[data-reads] [role=toolbar]")?.getBoundingClientRect();
      return (caret?.top ?? 0) - (tool?.bottom ?? 0);
    });
  for (let i = 0; i < 39; i++) await page.keyboard.press("ArrowUp");
  await expect.poll(edges).toBeGreaterThan(0);
  await expectAccessible(page);
  await page.keyboard.press("Shift+Tab");
  await expect(tools(page, "Rose").getByRole("button", { name: "+ Add note" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(draft(page, "Rose")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(tools(page, "Rose")).toHaveCount(0);
});

test("in a long draft the page stays where it is while the author writes", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  const long = example();
  const lines = Array.from({ length: 200 }, (_, i) => `<p>Line ${i} of a long night.</p>`).join("");
  await open(page, {
    ...long,
    scenes: long.scenes.map((each) => ({ ...each, text: lines })),
  });
  await tab(page, "Text").click();
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  const whole = await height();
  const line = draft(page, "Blank").getByText("Line 100 of");
  // In the middle, where the format tools don't lie over it.
  await line.evaluate((words) => words.scrollIntoView({ block: "center" }));
  await line.click({ position: { x: 1, y: 8 } });
  // A text is as high with an editor as before it has one.
  expect(Math.abs((await height()) - whole)).toBeLessThanOrEqual(2);
  await page.waitForTimeout(300);
  const before = await line.boundingBox();
  await page.keyboard.type("Slowly, ");
  await expect(draft(page, "Blank").getByText("Slowly, Line 100 of")).toBeVisible();
  expect((await line.boundingBox())?.y).toBeCloseTo(before?.y ?? NaN, 0);
  // The caret never leaves the window, however much is written.
  for (let i = 0; i < 30; i++) await page.keyboard.press("Enter");
  await page.keyboard.type("Here.");
  await expect(draft(page, "Blank").getByText("Here.")).toBeInViewport({ ratio: 1 });
});

test("a note on a passage stays with its words", async ({ page }) => {
  await open(page);
  await tab(page, "Text").click();
  await draft(page, "Ash").getByText("It snows.").click({ clickCount: 3 });
  await tools(page, "Ash").getByRole("button", { name: "+ Add note" }).click();
  await expect(page.getByRole("textbox", { name: "Note on “It snows.”" })).toBeFocused();
  await page.keyboard.type("Too soon?");
  await button(page, "Close the note on “It snows.”").click();
  await expect(draft(page, "Ash").locator("[data-note]")).toHaveText("It snows.");
  await draft(page, "Ash").getByText("She sweeps").click();
  await page.keyboard.type("Slowly");
  // A click is for the caret, and the keys go to the note.
  await draft(page, "Ash").locator("[data-note]").click();
  await expect(draft(page, "Ash")).toBeFocused();
  await page.keyboard.press("Alt+Enter");
  await expect(page.getByRole("textbox", { name: "Note on “It snows.”" })).toHaveText("Too soon?");
});

test("the bar goes when reading on, and comes back", async ({ page }) => {
  await open(page);
  await tab(page, "Text").click();
  await page.mouse.move(640, 500);
  await page.mouse.wheel(0, 600);
  await expect(bar(page)).not.toBeVisible();
  await page.mouse.wheel(0, -100);
  await expect(bar(page)).toBeVisible();
  await expect(bar(page)).toBeInViewport();
});

test("a scene opens from its title, and the keys of other views do nothing", async ({ page }) => {
  await open(page);
  await tab(page, "Text").click();
  const title = page.getByRole("textbox", { name: "Title", exact: true });
  await inspector(page, "Ash").focus();
  await expect(inspector(page, "Ash")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(title).toHaveValue("Ash");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(inspector(page, "Ash")).toBeFocused();
  await page.keyboard.press("Delete");
  await page.keyboard.press("u");
  await expect(book(page)).toContainText("She sweeps");
  await book(page).getByRole("heading", { name: "Snow" }).dblclick();
  await expect(title).toHaveValue("Snow");
});

test("the line that is read stays where it is when a dock opens and closes", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page);
  await tab(page, "Text").click();
  await page.mouse.move(400, 500);
  await page.mouse.wheel(0, 1200);
  await expect(book(page).getByText("Night line 20 ")).toBeInViewport();
  const line = await book(page)
    .locator("p")
    .evaluateAll((all) => all.find((each) => each.getBoundingClientRect().top > 120)?.textContent);
  const before = await topOf(page, line ?? "");
  const stays = () =>
    expect
      .poll(async () => Math.abs((await topOf(page, line ?? "")) - before))
      .toBeLessThanOrEqual(30);
  // The button is above what shows, and a real click would scroll there.
  await button(page, "Scene Inspector").dispatchEvent("click");
  await expect(page.getByRole("complementary", { name: "Inspectors" })).toBeVisible();
  await stays();
  await button(page, "Close Scene Inspector").click();
  await expect(page.getByRole("complementary", { name: "Inspectors" })).toHaveCount(0);
  await stays();
});

test("what is written in the Scene Inspector is in the text at once, and the reader keeps the place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 700 });
  await open(page);
  await tab(page, "Text").click();
  await inspector(page, "Ash").focus();
  await page.keyboard.press("Enter");
  await page.mouse.move(600, 500);
  await page.mouse.wheel(0, 1200);
  await expect(book(page).getByText("Night line 20 ")).toBeInViewport();
  const before = await topOf(page, "Night line 20 ");
  const writing = page.getByRole("textbox", { name: "Main text", exact: true });
  await writing.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowLeft");
  for (const words of ["First.", "Then.", "And then."]) {
    await page.keyboard.type(words);
    await page.keyboard.press("Enter");
  }
  await expect(book(page).locator("p").first()).toHaveText("First.");
  await expect
    .poll(async () => Math.abs((await topOf(page, "Night line 20 ")) - before))
    .toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Close Scene Inspector" }).click();
  // Also when the scene that is being read changes above the line.
  await inspector(page, "Rose").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue("Rose");
  // The button stands at the top of the scene, and brought the page there.
  await page.mouse.wheel(0, 600);
  await expect(book(page).getByText("Night line 20 ")).toBeInViewport();
  await page.waitForTimeout(300);
  const again = await topOf(page, "Night line 20 ");
  await writing.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("Late.");
  await page.keyboard.press("Enter");
  await expect(book(page).getByText("Late.")).toBeAttached();
  await expect
    .poll(async () => Math.abs((await topOf(page, "Night line 20 ")) - again))
    .toBeLessThanOrEqual(1);
});

test("it opens at the scene that was last clicked, and follows a move", async ({ page }) => {
  await open(page);
  await tab(page, "Scenes").click();
  await page.getByRole("row", { name: "Rain" }).click({ position: { x: 4, y: 4 } });
  await tab(page, "Text").click();
  await expect(book(page).getByText("Rain on the road.")).toBeInViewport();
  await expect(book(page).getByText("She sweeps")).not.toBeInViewport();
  // Nobody has read on yet, so the bar is still there once it could have slid away.
  await page.waitForTimeout(400);
  await expect(bar(page)).toBeVisible();
  await tab(page, "Scenes").click();
  await page.getByRole("row", { name: "Rain" }).focus();
  await page.getByRole("row", { name: "Rain" }).click({ position: { x: 4, y: 4 } });
  await page.keyboard.press("u");
  await tab(page, "Text").click();
  await expect(book(page).getByRole("heading", { level: 2 })).toHaveText([
    "Arrival",
    "Storm",
    "Home",
  ]);
  await expect(book(page)).not.toContainText("Rain on the road.");
});

test("chapters without any scene each offer their first one", async ({ page }) => {
  await open(page, { ...example(), scenes: [] });
  await tab(page, "Text").click();
  await expect(book(page).getByRole("heading", { level: 2 })).toHaveText([
    "Arrival",
    "Storm",
    "Home",
  ]);
  await button(page, "+ Add scene to Storm").click();
  await expect(
    book(page).getByRole("region", { name: "Storm" }).getByRole("heading", { level: 3 }),
  ).toHaveText("New Card");
});

test("Undo in a text still works after the author was far away on the page", async ({ page }) => {
  const long = `<p>${"She goes on through the snow. ".repeat(400).trim()}</p>`;
  const scenes = ["One", "Two", "Three", "Four"].map((name) =>
    scene(name, "carrival", { text: long }),
  );
  await open(page, { ...example(), scenes });
  await tab(page, "Text").click();
  await draft(page, "One").click({ position: { x: 5, y: 5 } });
  await page.keyboard.type("Zebra ");
  await expect(draft(page, "One")).toContainText("Zebra");
  await draft(page, "Four").scrollIntoViewIfNeeded();
  await draft(page, "Four").focus();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.evaluate(() => new Promise((done) => setTimeout(done, 200)));
  await draft(page, "One").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(draft(page, "One")).not.toContainText("Zebra");
});

test("smart quotes are on or off in every text at once", async ({ page }) => {
  const scenes = ["One", "Two"].map((name) => scene(name, "carrival", { text: "<p>Snow.</p>" }));
  await open(page, { ...example(), scenes });
  await tab(page, "Text").click();
  await draft(page, "One").click();
  await tools(page, "One").getByRole("button", { name: "Smart quotes" }).click();
  await draft(page, "Two").click();
  await page.keyboard.type('"');
  await expect(draft(page, "Two")).toContainText('"');
});

test("a précis keeps the quotes and dashes that are typed, as in the Scene Inspector", async ({
  page,
}) => {
  const scenes = [scene("One", "carrival", { precis: "<p>Snow</p>", text: "<p>Ice</p>" })];
  await open(page, { ...example(), scenes });
  await tab(page, "Text").click();
  const precis = page.getByRole("textbox", { name: "Précis of One", exact: true });
  await precis.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type('"No" -- wait...');
  await expect(precis).toHaveText('"No" -- wait...');
  await draft(page, "One").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type('"No"');
  await expect(draft(page, "One")).toHaveText("“No”");
});

test("without scenes it offers one to write", async ({ page }) => {
  await openBlank(page);
  await tab(page, "Text").click();
  await expect(page.getByText("No scenes to write yet.")).toBeVisible();
  await expectAccessible(page);
  await button(page, "+ Add scene").click();
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue("New Card");
  await page.getByRole("textbox", { name: "Précis", exact: true }).fill("She leaves.");
  await expect(book(page)).toContainText("She leaves.");
});

/**
 * How long a letter may take. It is about 50 ms on a computer of an author, and up to 260 ms on those
 * of GitHub, which run other tests meanwhile.
 */
const PER_LETTER = process.env.CI ? 500 : 200;

test("a story of 300,000 words opens and follows typing without a delay", async ({ page }) => {
  test.slow();
  const words = `<p>${"She goes on through the long night and the snow. ".repeat(6).trim()}</p>`;
  const chapters = Array.from({ length: 60 }, (_, i) => ({
    id: `c${i}`,
    color: null,
    title: `Part ${i}`,
    notes: "",
  }));
  const scenes = Array.from({ length: 1000 }, (_, i) =>
    scene(`N${i}`, `c${Math.floor((i * 60) / 1000)}`, { text: words.repeat(5) }),
  );
  await open(page, { ...newStory("Cinder"), chapters, scenes });
  const start = Date.now();
  await tab(page, "Text").click();
  await expect(book(page)).toBeVisible();
  const opened = Date.now() - start;
  await button(page, "Contents").click();
  await expect(page.getByRole("navigation").getByRole("listitem")).toHaveCount(1000);
  await inspector(page, "N0").focus();
  await page.keyboard.press("Enter");
  await page.getByRole("textbox", { name: "Précis", exact: true }).focus();
  const typing = Date.now();
  await page.keyboard.type("twenty letters here.");
  await expect(page.getByRole("textbox", { name: "Précis", exact: true })).toHaveText(
    "twenty letters here.",
  );
  const perKey = (Date.now() - typing) / 20;
  expect(opened).toBeLessThan(3000);
  expect(perKey).toBeLessThan(PER_LETTER);
  // And on the page itself, far down.
  await page.keyboard.press("Escape");
  await page.getByRole("navigation").getByRole("button", { name: /^N500/ }).click();
  await draft(page, "N500").click({ position: { x: 5, y: 5 } });
  const writing = Date.now();
  await page.keyboard.type("twenty letters here.");
  await expect(draft(page, "N500")).toContainText("twenty letters here.");
  expect((Date.now() - writing) / 20).toBeLessThan(PER_LETTER);
  // Only what is near the window has an editor.
  expect(await book(page).locator("[contenteditable]").count()).toBeLessThan(12);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger writes in a scene, and nothing is wider than the page", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page);
    await tab(page, "Text").click();
    await draft(page, "Snow").tap();
    await expect(draft(page, "Snow")).toBeFocused();
    await page.keyboard.type("She opens it.");
    await expect(draft(page, "Snow")).toHaveText("She opens it.");
    await expect(draft(page, "Snow")).toBeInViewport();
    await tools(page, "Snow").getByRole("button", { name: "Bulleted list" }).tap();
    await expect(draft(page, "Snow").getByRole("listitem")).toHaveText("She opens it.");
    await expect(draft(page, "Snow")).toBeFocused();
    await expectAccessible(page);
    const isWide = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(isWide).toBe(false);
    await inspector(page, "Ash").tap();
    await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue("Ash");
  });
});

test("the caret clears expanded Names and Quick colours at 320 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const story = example();
  const tags = ["Mara", "Jan", "Ken", "Annie", "Frank", "Lucy"].map((name) => ({
    name,
    id: "t" + name,
    type: "theme" as const,
    color: "#1565c0" as const,
    icon: "",
    description: "",
    otherNames: [],
    notes: "",
  }));
  await open(page, {
    ...story,
    tags,
    scenes: story.scenes.map((scene) =>
      scene.title === "Rose"
        ? { ...scene, text: "<p>Mara Jan Ken Annie Frank Lucy</p>" + LINES }
        : scene,
    ),
  });
  await tab(page, "Text").click();
  const field = draft(page, "Rose");
  await field.focus();
  await tools(page, "Rose")
    .getByRole("button", { name: /^Names/ })
    .click();
  await button(page, "Quick colours").click();
  const names = page.getByRole("group", { name: /Names in Main text of Rose/ });
  await expect(names).toBeVisible();
  await field.focus();
  await page.keyboard.press("ControlOrMeta+End");
  for (let i = 0; i < 38; i++) await page.keyboard.press("ArrowUp");
  await expect
    .poll(() =>
      names.evaluate((node) => {
        const caret = getSelection()?.getRangeAt(0).getBoundingClientRect();
        return (caret?.top ?? 0) - node.parentElement!.getBoundingClientRect().bottom;
      }),
    )
    .toBeGreaterThan(0);
});
