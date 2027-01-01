import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { withNotes } from "./jotterNotes.ts";
import { chooseInMenu, expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES, view } from "./skins.ts";
import { chooseInText, textGear } from "./textOptions.ts";

const panel = (page: Page) => page.getByRole("region", { name: "Find and Replace" });
const find = (page: Page) => panel(page).getByLabel("Find", { exact: true });
const instead = (page: Page) => panel(page).getByLabel("Replace with");
const inPanel = (page: Page, name: string | RegExp) =>
  panel(page).getByRole("button", { name, exact: true });
const found = (page: Page) => panel(page).getByText(/Searched: /);
const row = (page: Page, number: number) =>
  panel(page)
    .getByRole("list", { name: "Matches" })
    .getByRole("listitem")
    .nth(number - 1);
const include = (page: Page, number: number) =>
  panel(page).getByRole("checkbox", { name: `Include match ${number}`, exact: true });
const radio = (page: Page, name: string) => panel(page).getByRole("radio", { name });
const box = (page: Page, name: string) => panel(page).getByRole("checkbox", { name });
const mainText = (page: Page, scene: string) =>
  page.getByRole("textbox", { name: `Main text of ${scene}`, exact: true });

const LINES = Array.from({ length: 40 }, (_, i) => `<p>Night line ${i + 1} goes on.</p>`).join("");

/**
 * "clock" is twice in Ash, where a note is on the second and the word after it, at the end of Snow,
 * twice in Rose and once in Fog, which is unplaced.
 */
function clocks(): Story {
  const texts: Readonly<Record<string, string>> = {
    sash: '<p>The <b>clock</b> struck.</p><p>An old <mark data-n="n1">clock was</mark> late.</p>',
    ssnow: `${LINES}<p>Then a clock.</p>`,
    srose: "<p>No Clock, two clocks.</p>",
    sfog: "<p>A clock in the fog.</p>",
  };
  const story = example();
  const note: Idea = {
    ...{ id: "n1", text: "<p>Which one?</p>", type: "event", x: 40, y: 40, where: "board" },
    ...{ reason: "", color: null, tags: [], became: [], belongsTo: [], drawing: "" },
    passages: [{ id: "n1", scene: "sash", words: "clock was" }],
  };
  const scenes = story.scenes.map((scene) => ({
    ...scene,
    text: texts[scene.id] ?? "",
    precis: scene.id === "sash" ? "<p>About a clock.</p>" : "",
  }));
  return { ...story, scenes, ideas: [note] };
}

async function open(page: Page, story = clocks()) {
  await openScenes(page, story);
  await view(page, "Text").click();
  await button(page, "Find and Replace").press("Enter");
  await expect(find(page)).toBeFocused();
}

/** The words that are marked in the text. */
const marked = (page: Page) =>
  page.evaluate(() => [...(CSS.highlights.get("found-words") ?? [])].map(String).join("|"));

test("words are found, seen in the text, replaced one by one, and brought back", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.type("clock");
  await expect(found(page)).toHaveText("5 matches in the whole book. Searched: Manuscript text.");
  await expect(inPanel(page, "Replace all (5)")).toBeVisible();
  await expect(row(page, 2)).toContainText("Ash · Manuscript text An old clock was late.");

  await page.keyboard.press("Enter");
  await expect(
    panel(page).getByText("1 of 5: Ash · Manuscript text. The clock struck."),
  ).toBeVisible();
  await expect(find(page)).toBeFocused();
  await expect.poll(() => marked(page)).toBe("clock");
  // The third is far down.
  await inPanel(page, "Next").click();
  await inPanel(page, "Next").click();
  await expect(mainText(page, "Snow").getByText("Then a clock.")).toBeInViewport();
  await expect.poll(() => marked(page)).toBe("clock");
  await inPanel(page, "Previous").click();
  await inPanel(page, "Previous").click();
  await expect(row(page, 1)).toHaveAttribute("data-active", "true");

  await instead(page).fill("bell");
  await inPanel(page, "Replace").click();
  await expect(panel(page).getByText(/^Replaced\. 1 of 4: Ash/)).toBeVisible();
  await expect(mainText(page, "Ash").locator("b, strong")).toHaveText("bell");
  await expect(row(page, 1)).toContainText("An old clock was late.");
  await inPanel(page, "Replace").click();
  await expect(mainText(page, "Ash").locator("[data-note]")).toHaveText("bell was");
  await chooseInMenu(page, "Undo");
  await expect(mainText(page, "Ash")).toContainText("The bell struck.");
  await chooseInMenu(page, "Undo");
  await expect(mainText(page, "Ash")).toContainText("The clock struck.");
  await expect(found(page)).toContainText("5 matches");
  await expect(mainText(page, "Ash").locator("[data-note]")).toHaveText("clock was");
  await expectCan(page, "Undo", false);
});

test("all are replaced but those left out, and one Undo and Redo do all of it", async ({
  page,
}) => {
  await open(page);
  await find(page).fill("clock");
  await instead(page).fill("clock tower");
  await include(page, 3).uncheck();
  await inPanel(page, "Replace all (4)").press("Enter");
  await expect(
    panel(page).getByText("4 matches replaced and 1 left out. One Undo takes all of it back."),
  ).toBeVisible();
  await expect(mainText(page, "Ash")).toContainText("The clock tower struck.");
  await expect(mainText(page, "Snow")).toContainText("Then a clock.");
  await expect(mainText(page, "Rose")).toContainText("No clock tower, two clock towers.");
  // Pressed again, it doesn't find the new words.
  await inPanel(page, "Replace all (0)").press("Enter");
  await expect(panel(page).getByText("Every match is left out.")).toBeVisible();
  await expect(mainText(page, "Ash")).not.toContainText("tower tower");

  await chooseInMenu(page, "Undo");
  await expect(mainText(page, "Rose")).toContainText("No Clock, two clocks.");
  await expect(mainText(page, "Ash").locator("[data-note]")).toHaveText("clock was");
  // As it was left.
  await expect(include(page, 3)).not.toBeChecked();
  await expect(inPanel(page, "Replace all (4)")).toBeVisible();
  await expectCan(page, "Undo", false);
  await chooseInMenu(page, "Redo");
  await expect(mainText(page, "Rose")).toContainText("No clock tower, two clock towers.");
});

test("each replacement is a step of its own, and goes on in the order of the story", async ({
  page,
}) => {
  await open(page);
  await mainText(page, "Ash").getByText("late.").click();
  await page.keyboard.press("End");
  // At once, so that other changes would be one step.
  await page.keyboard.type(" Yes.");
  await find(page).fill("clock");
  await instead(page).fill("bell");
  await inPanel(page, /^Snow/).click();
  await inPanel(page, "Replace").click();
  await expect(panel(page).getByText(/^Replaced\. 3 of 4: Rose/)).toBeVisible();
  await inPanel(page, "Replace").click();
  await expect(panel(page).getByText(/^Replaced\. 3 of 3: Rose/)).toBeVisible();
  await chooseInMenu(page, "Undo");
  await expect(mainText(page, "Rose")).toContainText("No Clock, two clocks.");
  await expect(mainText(page, "Snow")).toContainText("Then a bell.");
  await chooseInMenu(page, "Undo");
  await expect(mainText(page, "Snow")).toContainText("Then a clock.");
  await expect(mainText(page, "Ash")).toContainText("late. Yes.");
});

test("where and what is searched is chosen, and nothing is searched that isn’t", async ({
  page,
}) => {
  await open(page);
  await expect(panel(page).getByText("Type the words to find.")).toBeVisible();
  await expect(radio(page, "This chapter")).toBeDisabled();
  await expect(panel(page).getByText("This scene · click a scene first")).toBeVisible();
  await find(page).fill("clock");
  await box(page, "With the unplaced scenes").check();
  await expect(found(page)).toHaveText(
    "6 matches in the whole book and the unplaced scenes. Searched: Manuscript text.",
  );
  await box(page, "Match case").check();
  await box(page, "Whole words").check();
  await expect(found(page)).toContainText("4 matches");
  await box(page, "Match case").uncheck();
  await box(page, "Whole words").uncheck();

  await mainText(page, "Ash").getByText("struck").click();
  await radio(page, "This chapter: “Arrival”").check();
  await expect(found(page)).toHaveText(
    "3 matches in this chapter: “Arrival”. Searched: Manuscript text.",
  );
  await radio(page, "This scene: “Ash”").check();
  await box(page, "Précis").check();
  await expect(found(page)).toContainText("3 matches in this scene: “Ash”.");
  await box(page, "Manuscript text").uncheck();
  await instead(page).fill("bell");
  await inPanel(page, "Replace all (1)").click();
  await expect(page.getByRole("textbox", { name: "Précis of Ash" })).toHaveText("About a bell.");
  await expect(mainText(page, "Ash")).toContainText("The clock struck.");
  await box(page, "Précis").uncheck();
  await expect(panel(page).getByText("Choose at least one kind of text.")).toBeVisible();
  // It goes with the scene, and never gets any wider.
  await box(page, "Manuscript text").check();
  await mainText(page, "Rose").click();
  await expect(found(page)).toHaveText(
    "2 matches in this scene: “Rose”. Searched: Manuscript text.",
  );
});

test("words on the edge of a passage are left out, and ask when they are replaced", async ({
  page,
}) => {
  await open(page);
  await find(page).fill("old clock");
  await instead(page).fill("bell");
  await expect(include(page, 1)).toBeDisabled();
  await expect(row(page, 1)).toContainText(
    "These words are only partly in the passage of the note on “clock was”. Replace it on its own.",
  );
  await expect(inPanel(page, "Replace all (0)")).toBeVisible();
  await inPanel(page, "Next").press("Enter");
  await inPanel(page, "Replace").press("Enter");
  const asks = page.getByRole("dialog", { name: "Replace “old clock” here?" });
  await expect(asks).toContainText("The note stays, and the new words belong to its passage.");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(asks).toHaveCount(0);
  await expect(panel(page)).toBeVisible();
  await expect(inPanel(page, "Replace")).toBeFocused();
  await expect(mainText(page, "Ash")).toContainText("An old clock was late.");
  await page.keyboard.press("Enter");
  await asks.getByRole("button", { name: "Replace" }).press("Enter");
  await expect(mainText(page, "Ash").locator("[data-note]")).toHaveText("bell was");
  await expect(panel(page).getByText("Replaced. Nothing more is found.")).toBeVisible();
  await expect(inPanel(page, "Replace")).toBeFocused();
});

test("a note in the Jotter is found once, and one that is elsewhere too asks", async ({ page }) => {
  const noted = withNotes(clocks(), { sash: "Wind the clock", srose: "Two clocks" });
  const ideas = noted.ideas.map((idea) =>
    idea.text.includes("Two")
      ? { ...idea, belongsTo: [...idea.belongsTo, { kind: "scene" as const, id: "sfog" }] }
      : idea,
  );
  await open(page, { ...noted, ideas });
  await find(page).fill("clock");
  await instead(page).fill("bell");
  await box(page, "Notes in the Jotter").check();
  await box(page, "Manuscript text").uncheck();
  await expect(found(page)).toContainText("2 matches");
  await expect(row(page, 2)).toContainText(
    "Note on “Rose” Two clocksThis note is also on “Fog”, which isn’t searched.",
  );
  await inPanel(page, "Replace all (1)").click();
  await expect(row(page, 1)).toContainText("Two clocks");
  await inPanel(page, "Next").click();
  await inPanel(page, "Replace").click();
  const asks = page.getByRole("dialog", { name: "Replace “clock” here?" });
  await expect(asks).toContainText("It is one note, so it changes there too.");
  await asks.getByRole("button", { name: "Replace" }).click();
  await expect(found(page)).toContainText("0 matches");
  await find(page).fill("bells");
  await inPanel(page, /^Note on “Rose”/).click();
  await inPanel(page, "Open this note").click();
  await expect(page.getByRole("region", { name: /^Idea Inspector/ })).toContainText("Two bells");
});

test("from a match the focus goes to its words, or to the scene that isn’t in the text", async ({
  page,
}) => {
  await open(page);
  await find(page).fill("clock");
  await inPanel(page, /^Snow/).press("Enter");
  await expect(inPanel(page, /^Snow/)).toBeFocused();
  await expect(inPanel(page, /^Snow/)).toHaveAttribute("aria-current", "true");
  await inPanel(page, "Go to these words").press("Enter");
  await expect(mainText(page, "Snow")).toBeFocused();
  await expect.poll(() => page.evaluate(() => String(document.getSelection()))).toBe("clock");
  await page.keyboard.type("bell");
  await expect(mainText(page, "Snow")).toContainText("Then a bell.");
  await expect(found(page)).toContainText("4 matches");

  await box(page, "With the unplaced scenes").check();
  await inPanel(page, /^Fog/).click();
  await inPanel(page, "Open this scene").click();
  await expect(page.getByRole("region", { name: /^Scene Inspector: .*Fog$/ })).toBeVisible();
  await box(page, "Manuscript text").uncheck();
  await box(page, "Précis").check();
  // Going to the words can have scrolled down, which hides the bar with the gear until scrolling up.
  await expect(async () => {
    await page.evaluate(() => window.scrollBy(0, -40));
    await expect(textGear(page)).toBeVisible({ timeout: 500 });
  }).toPass();
  await chooseInText(page, "Show précis");
  await inPanel(page, /^Ash/).click();
  await expect(inPanel(page, "Open this scene")).toBeVisible();
});

test("Escape closes it, its words stay, and the contents take its place", async ({ page }) => {
  await open(page);
  await find(page).fill("clock");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(button(page, "Find and Replace")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(find(page)).toHaveValue("clock");
  await button(page, "Contents").click();
  await expect(panel(page)).toHaveCount(0);
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents).toBeVisible();
  await button(page, "Find and Replace").click();
  await expect(contents).toHaveCount(0);
  await button(page, "Close Find and Replace").click();
  await expect(contents).toBeVisible();
});

test("in a narrow window everything can be reached, and the text comes back", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await find(page).fill("clock");
  await instead(page).fill("bell");
  for (const name of ["Previous", "Next", "Replace", "Replace all (5)"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(inPanel(page, name)).toBeInViewport({ ratio: 1 });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expectAccessible(page);
  await inPanel(page, "Next").click();
  await expect(row(page, 1)).toBeInViewport();
  await page.setViewportSize({ width: 320, height: 256 });
  await inPanel(page, "Go to these words").click();
  await expect(panel(page)).toHaveCount(0);
  await expect(mainText(page, "Ash")).toBeFocused();
});

test("with an Inspector at the side the panel doesn’t stay over the words either", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await open(page);
  await button(page, "Scene Inspector").click();
  await find(page).fill("clock");
  await inPanel(page, "Next").click();
  await inPanel(page, "Go to these words").press("Enter");
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator(":focus")).toBeInViewport();
});

test("it can be read in every skin", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  await find(page).fill("old clock");
  await inPanel(page, "Next").click();
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await choose(page, skin);
      await expect(row(page, 1)).toBeVisible();
      await expectAccessible(page);
    });
  }
});

test("a long list shows a part, and counts all of it", async ({ page }) => {
  const story = clocks();
  const text = "<p>tick tick tick tick tick</p>".repeat(50);
  await open(page, {
    ...story,
    scenes: story.scenes.map((scene) => (scene.id === "srose" ? { ...scene, text } : scene)),
  });
  await find(page).fill("tick");
  await expect(found(page)).toContainText("250 matches");
  await expect(panel(page).getByRole("listitem")).toHaveCount(100);
  await inPanel(page, "Show more of the 250 matches").click();
  await expect(panel(page).getByRole("listitem")).toHaveCount(200);
  await inPanel(page, "Previous").click();
  await expect(panel(page).getByText(/^250 of 250: Rose/)).toBeVisible();
  await expect(row(page, 250)).toBeInViewport();
});

test("Return right after the last letter finds the words, before the list is ready", async ({
  page,
}) => {
  await open(page);
  /** Types and presses in one go, so that the page has no time to make the list. */
  const typeAndPress = (words: string, name: string) =>
    find(page).evaluate(
      async (field: HTMLInputElement, [typed, pressed]) => {
        field.focus();
        field.select();
        document.execCommand("insertText", false, typed);
        // The field has the words by then, and the list comes in a later task.
        await Promise.resolve();
        const list = field.form?.parentElement?.querySelectorAll("button") ?? [];
        const press = [...list].find((each) => each.textContent.startsWith(pressed));
        const before = document.querySelectorAll('[aria-label="Matches"] > li').length;
        press?.click();
        return before;
      },
      [words, name] as const,
    );
  const says = (words: string) => expect(panel(page).getByText(words)).toBeVisible();

  // The list is still that of nothing.
  expect(await typeAndPress("clock", "Next")).toBe(0);
  await says("1 of 5: Ash · Manuscript text. The clock struck.");
  await expect(row(page, 1)).toHaveAttribute("data-active", "true");

  // Nor does it go to a match of the words before.
  await typeAndPress("Night line 7", "Next");
  await says("1 of 1: Snow · Manuscript text. Night line 7 goes on.");
  await typeAndPress("clockwork", "Next");
  await says("Nothing is found.");

  // What the author hasn't seen isn't replaced.
  await typeAndPress("clock", "Replace all");
  await says("Still looking. Try again in a moment.");
  await expectCan(page, "Undo", false);
});
