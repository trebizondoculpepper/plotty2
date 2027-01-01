import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button } from "./byName.ts";
import { chooseIn, expectOn, expectOptions, inspectorNamed, optionsOf } from "./inspector.ts";
import { chooseInMenu, expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES, view } from "./skins.ts";
import { setGoal, type Goal, type GoalOf } from "../src/model/goal.ts";
import type { Story } from "../src/model/story.ts";
import { addTag } from "../src/model/tags.ts";
import { done } from "../src/testing/done.ts";

const WORDS = Array.from({ length: 330 }, () => "snow").join(" ");

function story() {
  const { scenes, ...rest } = example();
  const texts: Record<string, string> = { sash: "<p>One two three.</p>", srose: `<p>${WORDS}</p>` };
  return {
    ...rest,
    scenes: scenes.map((each) => ({
      ...each,
      text: texts[each.id] ?? (each.id === "sfog" ? "<p>Out of it.</p>" : ""),
    })),
  };
}

const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const item = (page: Page) => page.getByRole("menuitem", { name: "Get Info", exact: true });
const info = (page: Page, name: string) => inspectorNamed(page, name);

/** The figures of a window, as names and values. */
const figures = (page: Page, name: string): Promise<Partial<Record<string, string>>> =>
  info(page, name)
    .locator("dl > div")
    .evaluateAll((rows) =>
      Object.fromEntries<string>(
        rows.map((each) => [
          each.querySelector("dt")?.textContent ?? "",
          each.querySelector("dd")?.textContent ?? "",
        ]),
      ),
    );

const expectFigures = (page: Page, name: string, wanted: Record<string, string>) =>
  expect.poll(() => figures(page, name)).toEqual(wanted);

async function getInfo(page: Page, scene: string) {
  await row(page, scene).press("Shift+F10");
  await item(page).press("Enter");
}

async function storyInfo(page: Page) {
  await page.getByRole("combobox", { name: "Search" }).fill("get info");
  await page.getByRole("option", { name: /^Get Info/ }).click();
}

const ASH = "Scene info: Chapter 1, Scene 1 — Ash";
const NONE = { "Characters, with spaces": "0", "Reading time": "0 minutes", Words: "0" };

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
});

test("a scene, a chapter and the story say how long they are, side by side", async ({ page }) => {
  await openScenes(page, story());
  await getInfo(page, "Ash");
  await expect(info(page, ASH)).toBeFocused();
  await expectFigures(page, ASH, {
    Position: "Chapter 1, Scene 1",
    Words: "3",
    "Characters, with spaces": "14",
    "Reading time": "less than a minute",
  });
  await expectOptions(optionsOf(info(page, ASH)), [
    ...["Dock left", "Dock right", "Float", "Keep across tabs", "Follow selection", "Collapse"],
  ]);
  await expectOn(optionsOf(info(page, ASH)), "Follow selection", false);
  await expectAccessible(page);
  await chooseIn(optionsOf(info(page, ASH)), "Dock left");

  await button(page, "Menu of Storm").press("Enter");
  await item(page).press("Enter");
  const STORM = "Chapter info: Chapter 2 — Storm";
  await expect(info(page, STORM)).toBeFocused();
  await expectFigures(page, STORM, {
    Position: "Chapter 2",
    Scenes: "1",
    Words: "330",
    "Characters, with spaces": "1,649",
    "Reading time": "about 2 minutes",
  });
  await expect(info(page, ASH)).toBeVisible();

  await chooseIn(optionsOf(info(page, STORM)), "Float");
  await page.getByRole("heading", { level: 1 }).click({ button: "right" });
  await item(page).click();
  const CINDER = "Story info: Cinder";
  await expectFigures(page, CINDER, {
    Chapters: "3",
    Scenes: "3",
    Words: "333",
    "Characters, with spaces": "1,663",
    "Reading time": "about 2 minutes",
    "Unplaced scenes": "2, not counted",
  });
  await expect(info(page, STORM)).toBeVisible();
  await expectOptions(optionsOf(info(page, CINDER)), [
    ...["Dock left", "Dock right", "Float", "Keep across tabs", "Collapse"],
  ]);
  await expectAccessible(page);

  // Nothing was written, and the focus goes back to where each was opened.
  await expectCan(page, "Undo", false);
  await button(page, "Close Story info").press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await button(page, "Close Chapter info").press("Enter");
  await expect(button(page, "Menu of Storm")).toBeFocused();
  await info(page, ASH).press("Escape");
  await expect(row(page, "Ash")).toBeFocused();
});

test("the figures go with writing, moving, renaming and Undo, and the window with its scene", async ({
  page,
}) => {
  await openScenes(page, story());
  await getInfo(page, "Ash");
  await chooseIn(optionsOf(info(page, ASH)), "Keep across tabs");
  await storyInfo(page);
  await expect(info(page, "Story info: Cinder")).toBeFocused();
  await chooseIn(optionsOf(info(page, "Story info: Cinder")), "Dock left");
  await chooseIn(optionsOf(info(page, "Story info: Cinder")), "Keep across tabs");

  await view(page, "Text").click();
  const text = page.getByRole("textbox", { name: "Main text of Ash", exact: true });
  await text.focus();
  await page.keyboard.type("Four ");
  await expect(text).toBeFocused();
  await expect.poll(async () => (await figures(page, ASH)).Words).toBe("4");
  await expect.poll(async () => (await figures(page, "Story info: Cinder")).Words).toBe("334");
  await expectAutosaved(page);
  await chooseInMenu(page, "Undo");
  await expect.poll(async () => (await figures(page, ASH)).Words).toBe("3");

  await view(page, "Scenes").click();
  await row(page, "Ash").click({ position: { x: 6, y: 6 } });
  await row(page, "Ash").press("ControlOrMeta+ArrowRight");
  const SECOND = "Scene info: Chapter 1, Scene 2 — Ash";
  await expect.poll(async () => (await figures(page, SECOND)).Position).toBe("Chapter 1, Scene 2");
  await row(page, "Ash").press("u");
  await expect.poll(async () => (await figures(page, "Story info: Cinder")).Words).toBe("330");
  await expectFigures(page, "Scene info: Unplaced — Ash", {
    Position: "Unplaced",
    Words: "3",
    "Characters, with spaces": "14",
    "Reading time": "less than a minute",
  });
  await row(page, "Ash").press("Delete");
  await expect(page.getByRole("region", { name: /^Scene info/ })).toHaveCount(0);

  // Another story takes the windows of this one away.
  await chooseInMenu(page, "New story");
  await page.getByRole("dialog").getByRole("button", { name: "Create story" }).click();
  await expect(page.getByRole("region", { name: /^Story info/ })).toHaveCount(0);
});

test("one that follows goes along with its own kind, and the focus stays", async ({ page }) => {
  await openScenes(page, story());
  await getInfo(page, "Ash");
  await chooseIn(optionsOf(info(page, ASH)), "Follow selection");
  await button(page, "Menu of Storm").press("Enter");
  await item(page).press("Enter");
  await chooseIn(optionsOf(info(page, "Chapter info: Chapter 2 — Storm")), "Dock left");
  await row(page, "Snow").click({ position: { x: 6, y: 6 } });
  const SNOW = "Scene info: Chapter 1, Scene 2 — Snow";
  await expectFigures(page, SNOW, { ...NONE, Position: "Chapter 1, Scene 2" });
  await expect(row(page, "Snow")).toBeFocused();
  await expect(info(page, "Chapter info: Chapter 2 — Storm")).toBeVisible();
});

test("the figures can be read in every skin", async ({ page }) => {
  test.setTimeout(90_000);
  await openScenes(page, story());
  await getInfo(page, "Ash");
  for (const name of SKIN_NAMES) {
    await choose(page, name);
    await expect(info(page, ASH).getByText("less than a minute")).toBeVisible();
    await expectAccessible(page);
  }
});

test("with several selected, the item says why it does nothing", async ({ page }) => {
  const off = page.getByRole("menuitem", {
    name: "Get Info Select one item to get info.",
    exact: true,
  });
  await openScenes(page, story());
  await row(page, "Ash").click({ position: { x: 6, y: 6 } });
  await row(page, "Snow").click({ modifiers: ["ControlOrMeta"], position: { x: 6, y: 6 } });
  await row(page, "Snow").press("Shift+F10");
  await expect(off).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("g");
  await expect(off).toBeFocused();
  await expectAccessible(page, ["landmark-one-main", "page-has-heading-one", "region"]);
  await page.keyboard.press("Enter");
  await off.dispatchEvent("click");
  await expect(off).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-inspector]")).toHaveCount(0);
});

test("Intensity has it for the scene of a point", async ({ page }) => {
  const { story: own, thing: tag } = done(addTag(story(), "Mood"));
  await openScenes(page, {
    ...own,
    scenes: own.scenes.map((each) =>
      each.id === "sash" ? { ...each, tags: [{ tag: tag.id, intensity: 50, role: "" }] } : each,
    ),
  });
  await view(page, "Intensity").click();
  await page.locator("[data-key]").first().press("Shift+F10");
  await item(page).press("Enter");
  await expect(info(page, ASH)).toBeFocused();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 700 } });

  test("on a small page it is at the bottom, with all its figures", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openScenes(page, story());
    await row(page, "Ash").press("Shift+F10");
    await item(page).tap();
    await expect(info(page, ASH)).toHaveAttribute("data-dock", "bottom");
    await info(page, ASH).getByText("less than a minute").scrollIntoViewIfNeeded();
    await expect(info(page, ASH).getByText("less than a minute")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
    await button(page, "Close Scene info").tap();
    await expect(info(page, ASH)).toHaveCount(0);
  });
});

/** What a window says about the target, without the other figures. */
const progress = async (page: Page, name: string) => {
  const all = Object.entries(await figures(page, name));
  const names = ["Words", "Target", "Left to write", "Over the target"];
  return all.filter(([each]) => names.includes(each)).map((each) => each.join(": "));
};

const withGoal = (now: Story, of: GoalOf, goal: Goal) => done(setGoal(now, of, goal)).story;
const words = (number: number): Goal => ({ unit: "words", number });

test("a target in words shows with what is left or too much, and goes with writing and Undo", async ({
  page,
}) => {
  const ash = { kind: "scene", id: "sash" } as const;
  let now: Story = withGoal(story(), ash, words(5));
  now = withGoal(now, { kind: "chapter", id: "cstorm" }, words(300));
  now = withGoal(now, { kind: "story" }, words(1333));
  await openScenes(page, now);
  await getInfo(page, "Ash");
  await chooseIn(optionsOf(info(page, ASH)), "Keep across tabs");
  const left = ["Words: 3", "Target: 5 words", "Left to write: 2 words"];
  await expect.poll(() => progress(page, ASH)).toEqual(left);
  await expectAccessible(page);

  await button(page, "Menu of Storm").press("Enter");
  await item(page).press("Enter");
  await expect
    .poll(() => progress(page, "Chapter info: Chapter 2 — Storm"))
    .toEqual(["Words: 330", "Target: 300 words", "Over the target: 30 words"]);
  // What is unplaced doesn't count.
  await storyInfo(page);
  await expect
    .poll(() => progress(page, "Story info: Cinder"))
    .toEqual(["Words: 333", "Target: 1,333 words", "Left to write: 1,000 words"]);

  await view(page, "Text").click();
  const text = page.getByRole("textbox", { name: /^Main text of .*Ash/ });
  await text.click();
  await page.keyboard.press("End");
  await page.keyboard.type(" Four five");
  await expect
    .poll(() => progress(page, ASH))
    .toEqual(["Words: 5", "Target: 5 words", "Left to write: None, the target is reached"]);
  await page.keyboard.type(" six");
  await expect
    .poll(() => progress(page, ASH))
    .toEqual(["Words: 6", "Target: 5 words", "Over the target: 1 word"]);
  await info(page, ASH).focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => progress(page, ASH)).toEqual(left);
});

test("a target in minutes is only named, and zero words are a target too", async ({ page }) => {
  let now: Story = { ...story(), kind: "play" };
  for (const id of ["carrival", "cstorm"])
    now = withGoal(now, { kind: "chapter", id }, { unit: "minutes", number: 45 });
  now = withGoal(now, { kind: "scene", id: "ssnow" }, words(0));
  now = withGoal(now, { kind: "scene", id: "sash" }, words(0));
  await openScenes(page, now);
  for (const [title, name, count] of [
    ["Arrival", "Act info: Act 1 — Arrival", "3"],
    ["Storm", "Act info: Act 2 — Storm", "330"],
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await button(page, `Menu of ${title}`).press("Enter");
    // oxlint-disable-next-line no-await-in-loop
    await item(page).press("Enter");
    // oxlint-disable-next-line no-await-in-loop
    await expect
      .poll(() => progress(page, name))
      .toEqual([`Words: ${count}`, "Target: 45 minutes on the stage"]);
  }
  await getInfo(page, "Snow");
  await expect
    .poll(() => progress(page, "Scene info: Act 1, Scene 2 — Snow"))
    .toEqual(["Words: 0", "Target: 0 words", "Left to write: None, the target is reached"]);
  await getInfo(page, "Ash");
  await expect
    .poll(() => progress(page, "Scene info: Act 1, Scene 1 — Ash"))
    .toEqual(["Words: 3", "Target: 0 words", "Over the target: 3 words"]);
});
