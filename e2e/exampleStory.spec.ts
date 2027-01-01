import { openTag } from "./tagType.ts";
import { inspectorNamed } from "./inspector.ts";
import { expectAutosaved } from "./autosaved.ts";
import { expectTitle, rename } from "./storyTitle.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { closeGuidance, guidance, guidanceLink, openGuidance, stages } from "./guidance.ts";
import { chooseInMenu, closeAutosaveNews, openBlank } from "./open.ts";

const screen = (page: Page) => page.getByRole("dialog", { name: "New story" });
const example = (page: Page) =>
  screen(page)
    .getByRole("group", { name: "Example stories" })
    .getByRole("radio", { name: "Cinderella", exact: true });
const contents = (page: Page) =>
  screen(page).getByRole("region", { name: "What Cinderella begins with" });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const chapter = (page: Page, name: RegExp) => page.getByRole("region", { name });

const paragraphs = (region: Locator) => region.getByRole("paragraph");

/** Makes a story from an example, and looks at its wheel. */
async function openExample(page: Page, name: string) {
  await page.goto("./");
  await screen(page).getByRole("radio", { name, exact: true }).check();
  await button(page, "Create story").click();
  await expectTitle(page, name);
  await view(page, "Wheel").click();
}

test("the example says what happens and what is in it, and opens with scenes and tags", async ({
  page,
}) => {
  await page.goto("./");
  const blank = screen(page).getByRole("radio", { name: "Completely blank" });
  await expect(blank).toBeChecked();
  await expect(blank).toHaveAccessibleDescription(
    "A completely empty project with no structure or predefined chapters.",
  );
  await blank.focus();
  await page.keyboard.press("ArrowDown");
  await expect(example(page)).toBeFocused();
  await expect(example(page)).toBeChecked();
  await expect(contents(page).getByRole("heading")).toHaveText([
    ...["Household", "The Ball", "Aftermath", "Unplaced", "Tags"],
  ]);
  await expect(contents(page).getByRole("listitem")).toHaveCount(44);
  // The names of the tags end it.
  await expect(paragraphs(contents(page))).toHaveText([/^Cinders, .*Glass slipper/]);
  await expect(example(page)).toHaveAccessibleDescription(/^Cinderella longs to escape .*\.$/);
  await expectAccessible(page);
  await page.keyboard.press("ArrowDown");
  const shrek = screen(page).getByRole("radio", { name: "Shrek", exact: true });
  await expect(shrek).toBeChecked();
  await expect(shrek).toHaveAccessibleDescription(
    "An ogre sets out to rescue a princess so he can get his swamp back. His growing affection for her complicates his plans for a quiet life alone.",
  );
  await expect(
    paragraphs(screen(page).getByRole("region", { name: "What Shrek begins with" })),
  ).toHaveText([/^Shrek, Donkey, .*secret$/]);
  await page.keyboard.press("ArrowUp");
  await button(page, "Create story").press("Enter");

  await expect(screen(page)).toHaveCount(0);
  await expectTitle(page, "Cinderella");
  await view(page, "Scenes").click();
  await expect(chapter(page, /^Household \(/).getByRole("row")).toHaveCount(11);
  await expect(chapter(page, /^The Ball \(/).getByRole("row")).toHaveCount(17);
  await expect(chapter(page, /^Aftermath \(/).getByRole("row")).toHaveCount(13);
  await page
    .getByRole("region", { name: "Tags", exact: true })
    .getByRole("button", { name: /Glass slipper 6$/ })
    .click();
  await expect(page.getByRole("status").filter({ hasText: "tagged Glass slipper" })).toContainText(
    "6 of 44 shown",
  );
});

test("changes stay in one copy, which comes back, and the next one is fresh", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Mine");
  await closeAutosaveNews(page);
  await chooseInMenu(page, "New story");
  await expect(screen(page)).toContainText("has changes that you haven’t downloaded");
  await example(page).check();
  await button(page, "Cancel").click();
  await expectTitle(page, "Mine");
  await expect(button(page, "Menu")).toBeFocused();

  await chooseInMenu(page, "New story");
  await screen(page).getByRole("textbox", { name: "Name of the story" }).fill("My Cinders");
  await example(page).check();
  await button(page, "Create story").click();
  await expectTitle(page, "My Cinders");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Mine");
  await chooseInMenu(page, "Redo");

  await view(page, "Scenes").click();
  await page.getByRole("row", { name: "Cinders scrubs the floors", exact: true }).press("Enter");
  const scene = page.getByRole("textbox", { name: "Title", exact: true });
  await scene.fill("Cinders sings");
  await scene.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("row", { name: "Cinders sings", exact: true })).toBeVisible();
  await expectAutosaved(page);
  await page.reload();
  await expectTitle(page, "My Cinders");
  await view(page, "Scenes").click();
  await expect(page.getByRole("row", { name: "Cinders sings", exact: true })).toBeVisible();

  await chooseInMenu(page, "New story");
  await example(page).check();
  await button(page, "Create story").click();
  await expectTitle(page, "Cinderella");
  await view(page, "Scenes").click();
  await expect(
    page.getByRole("row", { name: "Cinders scrubs the floors", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("row", { name: "Cinders sings", exact: true })).toHaveCount(0);
});

test("Shrek opens with its guide, which can go without touching the plot", async ({ page }) => {
  await page.goto("./");
  await example(page).focus();
  await page.keyboard.press("ArrowDown");
  const card = screen(page).getByRole("radio", { name: "Shrek", exact: true });
  await expect(card).toBeChecked();
  const inside = screen(page).getByRole("region", { name: "What Shrek begins with" });
  await expect(inside.getByRole("heading")).toHaveText([
    ...["The Swamp", "The Rescue", "The Wedding", "Tags"],
  ]);
  await expect(inside.getByRole("listitem")).toHaveCount(19);
  await expectAccessible(page);
  await button(page, "Create story").press("Enter");
  await expectTitle(page, "Shrek");
  await expect(stages(page)).toHaveAccessibleName("Stages of Christopher Vogler’s Hero’s Journey");
  await expect(stages(page).getByRole("button")).toHaveCount(12);
  const wedges = page.locator("[data-scene] > path, [data-band] > path");
  const shapes = () => wedges.evaluateAll((all) => all.map((path) => path.getAttribute("d")));
  const before = await shapes();
  expect(before).toHaveLength(22);
  await stages(page).getByRole("button", { name: "Ordinary World" }).click();
  await expect(page.getByRole("dialog", { name: "Ordinary World" })).toContainText("his swamp");
  await page.keyboard.press("Escape");

  await openGuidance(page);
  await expect(guidance(page)).toHaveValue("heros-journey");
  await guidance(page).selectOption("Off");
  await closeGuidance(page);
  await expect(guidanceLink(page)).toBeVisible();
  expect(await shapes()).toEqual(before);
  await expectAutosaved(page);
  await page.reload();
  await expect(guidanceLink(page)).toBeVisible();
  await expect(stages(page)).toHaveCount(0);

  await chooseInMenu(page, "New story");
  await card.check();
  await button(page, "Create story").click();
  await expect(stages(page).getByRole("button")).toHaveCount(12);
});

// The scenes and the guide of each example are in src/examples.test.ts, and stages.spec.ts draws
// every guide. This one has the most stages.
test("Star Wars opens with its scenes on the wheel and its guide in the hub", async ({ page }) => {
  await openExample(page, "Star Wars");
  await expect(stages(page)).toHaveAccessibleName("Stages of Joseph Campbell’s Monomyth");
  await expect(stages(page).getByRole("button")).toHaveCount(17);
  await expect(page.locator("[data-scene]")).toHaveCount(18);
  await stages(page).getByRole("button").first().click();
  await expect(page.getByRole("dialog", { name: /./ })).toContainText("Stage 1 of 17");
  await expectAccessible(page);
});

for (const [name, character, title] of [
  ["Shrek", "Donkey", "Ogres have layers"],
  ["Julius Caesar", "Brutus", "Two speeches"],
] as const) {
  test(`in ${name}, a character has one colour in every view, also a new one`, async ({ page }) => {
    await openExample(page, name);
    // The label "Deep blue", and "Deep pink" after it. A line has a darker shade of each.
    const views = async (background: string, line: string) => {
      const drawn = page.locator(`[data-tag-line][style*="--on-light: ${line}"]`);
      await view(page, "Tags").click();
      const inList = page.locator("button[data-tag]", { hasText: character }).first();
      await expect(inList.locator("span").first()).toHaveCSS("background-color", background);
      await view(page, "Wheel").click();
      // Its notes are ideas, and how many there are comes after its title.
      const scene = page.getByRole("option", { name: `${title}, 1 linked idea`, exact: true });
      await scene.hover();
      const inPreview = page.getByRole("tooltip").getByRole("listitem");
      await expect(inPreview.filter({ hasText: character })).toHaveCSS("border-color", background);
      await scene.press("Enter");
      // Later that of the tag is open beside it.
      const inspector = inspectorNamed(page, /^Scene Inspector/);
      const inScene = inspector.getByRole("listitem", { name: character, exact: true });
      await expect(inScene.locator("[data-tag-border]")).toHaveCSS("border-color", background);
      await button(page, "Close Scene Inspector").click();
      await view(page, "Threads").click();
      await page.getByRole("tab", { name: "Threads" }).click();
      const box = page
        .getByRole("region", { name: character, exact: true })
        .locator("[data-scene-row] button");
      await expect(box.first()).toHaveCSS("background-color", background);
      await page.getByRole("tab", { name: "Encounters" }).click();
      await expect(drawn.first()).toBeAttached();
      await view(page, "Intensity").click();
      await page.getByRole("combobox", { name: "Show" }).selectOption("character");
      await expect(drawn.first()).toBeAttached();
    };
    await views("rgb(154, 189, 239)", "#7a95bd");
    await view(page, "Tags").click();
    await openTag(page, character);
    await button(page, "Colour: Deep blue").click();
    await button(page, "Deep pink").click();
    await views("rgb(239, 154, 203)", "#c47ea6");
    await expectAutosaved(page);
    await page.reload();
    await views("rgb(239, 154, 203)", "#c47ea6");
  });
}

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a finger opens the example", async ({ page }) => {
    await page.goto("./");
    await example(page).tap();
    await expect(contents(page)).toBeVisible();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await button(page, "Create story").tap();
    await expectTitle(page, "Cinderella");
  });
});

test("the heading of the Scene Inspector says which scene of which chapter it is", async ({
  page,
}) => {
  await openExample(page, "Cinderella");
  await page.getByRole("tab", { name: "Wheel", exact: true }).click();
  const placed = page.getByRole("group", { name: "Placed scenes" }).getByRole("option");
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  await placed.first().click();
  await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
  await expect(editor).toHaveAccessibleName(/^Scene Inspector: Chapter 1, Scene 1 — \S/);
  // Each scene in turn, until the first one of the second chapter.
  let number = 1;
  for (const next of (await placed.all()).slice(1)) {
    await next.click();
    number += 1;
    const heading = editor.getByRole("heading").first();
    await expect(heading).toHaveText(new RegExp(`^Chapter (1, Scene ${number}|2, Scene 1) — `));
    if (await heading.getByText("Chapter 2").isVisible()) break;
  }
  expect(number).toBeGreaterThan(2);
  await expect(editor).toHaveAccessibleName(/^Scene Inspector: Chapter 2, Scene 1 — \S/);
});

/** The examples that have the beats of a genre, which is offered without a story too. */
const WORKED = [
  {
    ...{ name: "Murder on the Orient Express", genre: "Murder mystery", card: /has an alibi\./ },
    scenes: [
      ...["The Closed World", "The Crime", "The Detective", "Suspects and Clues"],
      ...["The False Lead", "The Setback", "The Missing Piece", "The Reveal"],
    ],
    ...{ opened: "The Setback", note: /^In the novel: The colonel/ },
  },
  {
    ...{ name: "When Harry Met Sally…", genre: "Romantic Comedy", card: /by wanting more\./ },
    scenes: [
      ...["Two Lives", "They Meet", "Thrown Together", "Growing Closer"],
      ...["Crossed Wires", "Bad Timing", "They Part", "Love Is Chosen"],
    ],
    ...{ opened: "Love Is Chosen", note: /^In the film: He sets out/ },
  },
];

for (const { name, genre, card, scenes, opened, note } of WORKED) {
  test(`${name} is a worked story beside the blank ${genre}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("./");
    const radio = screen(page).getByRole("radio", { name, exact: true });
    await radio.check();
    await expect(radio).toHaveAccessibleDescription(card);
    await expectAccessible(page);
    await page.setViewportSize({ width: 1300, height: 900 });
    await button(page, "Create story").click();
    await expectTitle(page, name);
    const expectStory = async () => {
      await view(page, "Wheel").click();
      await expect(page.locator("[data-scene]")).toHaveText(
        scenes.map((title) => new RegExp(title)),
      );
      await expect(stages(page).getByRole("button")).toHaveCount(3);
    };
    await expectStory();
    await expectAccessible(page);
    await page
      .getByRole("option", { name: `${opened}, 1 linked idea`, exact: true })
      .press("Enter");
    const inspector = inspectorNamed(page, /^Scene Inspector/);
    await expect(inspector.getByRole("button", { name: note })).toBeVisible();
    // It is the author's own now. What they change is there after a reload, also in Text.
    const title = inspector.getByRole("textbox", { name: "Title", exact: true });
    await title.fill(`${opened}, changed`);
    await title.press("Enter");
    await expectAutosaved(page);
    await page.reload();
    await expectTitle(page, name);
    await expectStory();
    await view(page, "Text").click();
    await expect(
      page.getByRole("main").getByText(`${opened}, changed`, { exact: true }).first(),
    ).toBeAttached();
    // The template is still there without a story.
    await chooseInMenu(page, "New story");
    await expect(screen(page).getByRole("radio", { name: genre })).toBeVisible();
  });
}
