import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { inspectorNamed, inspectorTab, keepAcross } from "./inspector.ts";
import { chooseInMenu, loadFile } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const all = (page: Page) => page.locator("[data-inspector]");
const window = inspectorNamed;
const ash = (page: Page) => window(page, "Scene Inspector: Chapter 1, Scene 1 — Ash");
const snow = (page: Page) => window(page, "Scene Inspector: Chapter 1, Scene 2 — Snow");
const storm = (page: Page) => window(page, /^Chapter Inspector: Chapter 2/);
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const titleIn = (inspector: ReturnType<typeof window>) =>
  inspector.getByRole("textbox", { name: "Title", exact: true });

async function openScene(page: Page, name: string) {
  await row(page, name).focus();
  await page.keyboard.press("Enter");
}

/** With the keys, since a window can cover the button. */
async function chooseForChapter(page: Page, name: string, item: string) {
  await button(page, `Menu of ${name}`).press("Enter");
  await page.getByRole("menuitem", { name: item, exact: true }).press("Enter");
}

/** A window can cover the scene. */
const clickScene = (page: Page, name: string) => row(page, name).dispatchEvent("click");

const box = async (inspector: ReturnType<typeof window>) => {
  const found = await inspector.boundingBox();
  if (!found) throw new Error("It doesn't show");
  return found;
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await openScenes(page, example());
});

/** Opens a story in which every scene has three tags. */
async function openTags(page: Page) {
  const story = example();
  const look = { type: "thing" as const, icon: "", description: "", otherNames: [], notes: "" };
  await loadFile(page, {
    ...story,
    tags: [
      { ...look, id: "tshoe", name: "The shoe", color: "#1565c0" },
      { ...look, id: "tclock", name: "The clock", color: "#aa3333" },
      { ...look, id: "tcoach", name: "The coach", color: "#338833" },
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      tags: ["tshoe", "tclock", "tcoach"].map((tag) => ({ tag, intensity: 2, role: "" })),
    })),
  });
}

/** Shows one that is behind another at the right. */
const show = (page: Page, name: string) => inspectorTab(page, "right", name).click();

test("they open at the right, one in front, and move to the left with all they have", async ({
  page,
}) => {
  const main = page.getByRole("main");
  const free = await box(main);
  await openScene(page, "Ash");
  const first = await box(ash(page));
  expect(first.x + first.width).toBe(1400);
  // The page makes room for it.
  expect((await box(main)).width).toBe(free.width - first.width);
  await openScene(page, "Snow");
  await expect(titleIn(snow(page))).toBeFocused();
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await expect(titleIn(storm(page))).toBeFocused();
  await expect(all(page)).toHaveCount(3);
  await expect(ash(page)).toHaveCount(0);
  await expectAccessible(page);

  // The arrow keys go through the tabs.
  await inspectorTab(page, "right", "Storm").press("Home");
  await expect(inspectorTab(page, "right", "Ash")).toBeFocused();
  await expect(titleIn(ash(page))).toHaveValue("Ash");
  await expect(storm(page)).toHaveCount(0);

  const words = ash(page).getByRole("textbox", { name: "Précis", exact: true });
  await words.fill("Cold ashes.");
  const move = button(page, "Move Scene Inspector: Chapter 1, Scene 1 — Ash to the left");
  await move.press("Enter");
  await expect(
    button(page, "Move Scene Inspector: Chapter 1, Scene 1 — Ash to the right"),
  ).toBeFocused();
  await expect(words).toHaveText("Cold ashes.");
  const left = await box(ash(page));
  const right = await box(storm(page));
  const middle = await box(main);
  expect(left.x).toBe(0);
  expect(left.x + left.width).toBeLessThanOrEqual(middle.x);
  expect(middle.x + middle.width).toBeLessThanOrEqual(right.x);
  expect(middle.width).toBeGreaterThan(400);
  await expectAccessible(page);

  await titleIn(ash(page)).fill("Cinders");
  await expect(window(page, "Scene Inspector: Chapter 1, Scene 1 — Cinders")).toBeVisible();
  // Another view leaves them, and a click on a scene too.
  await tab(page, "Wheel").click();
  await expect(all(page)).toHaveCount(3);
  await tab(page, "Scenes").click();
  await clickScene(page, "Rose");
  await expect(all(page)).toHaveCount(3);

  // The names of their buttons tell them apart, and closing one leaves the others.
  await show(page, "Snow");
  await button(page, "Close Scene Inspector: Chapter 1, Scene 2 — Snow").press("Enter");
  await expect(row(page, "Snow")).toBeFocused();
  await expect(titleIn(storm(page))).toBeVisible();
  await button(page, "Close Chapter Inspector").press("Enter");
  await button(page, "Close Scene Inspector").press("Enter");
  expect((await box(main)).width).toBe(free.width);
});

test("on the other side it is scrolled to where it was", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 400 });
  await openScene(page, "Ash");
  const scrolled = () =>
    ash(page).evaluate((each) => Math.max(...Array.from(each.children, (part) => part.scrollTop)));
  await titleIn(ash(page)).hover();
  await page.mouse.wheel(0, 120);
  await expect.poll(scrolled).toBe(120);
  await button(page, "Move Scene Inspector to the left").press("Enter");
  await expect(button(page, "Move Scene Inspector to the right")).toBeFocused();
  expect(await scrolled()).toBe(120);
});

test("with room for one dock both sides share it, and in a small window they float", async ({
  page,
}) => {
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  await button(page, /^Move Scene Inspector.* to the left$/).press("Enter");
  await expect(ash(page)).toBeVisible();
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(inspectorTab(page, "left", "Snow")).toHaveAttribute("aria-selected", "true");
  await inspectorTab(page, "left", "Ash").click();
  await expect(snow(page)).toHaveCount(0);
  await titleIn(ash(page)).focus();
  await page.setViewportSize({ width: 700, height: 800 });
  await expect(snow(page)).toBeVisible();
  await expect(titleIn(ash(page))).toBeFocused();
  await expect(button(page, "Size of Scene Inspector: Chapter 1, Scene 1 — Ash")).toBeVisible();
});

test("a scene that is open already is shown, not opened again", async ({ page }) => {
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  await openScene(page, "Ash");
  await expect(titleIn(ash(page))).toBeFocused();
  await expect(all(page)).toHaveCount(2);
  // The button above the view leads there too, since Ash was clicked last.
  await clickScene(page, "Ash");
  await button(page, "Scene Inspector").click();
  await expect(titleIn(ash(page))).toBeFocused();
  await expect(all(page)).toHaveCount(2);
});

test("the button above the view opens one that follows the clicks beside those that stay", async ({
  page,
}) => {
  await openScene(page, "Ash");
  await clickScene(page, "Snow");
  await button(page, "Scene Inspector").click();
  await expect(button(page, "Scene Inspector")).toHaveAttribute("aria-expanded", "true");
  await expect(titleIn(snow(page))).toBeFocused();
  const rose = window(page, /^Scene Inspector: Chapter 2, Scene 1/);
  await clickScene(page, "Rose");
  await expect(titleIn(rose)).toHaveValue("Rose");
  // Ash has one, so this one stays at Rose.
  await clickScene(page, "Ash");
  await expect(titleIn(rose)).toHaveValue("Rose");
  await expect(all(page)).toHaveCount(2);
  // Escape outside them closes one at a time, the last first.
  await page.keyboard.press("Escape");
  await expect(all(page)).toHaveCount(1);
  await expect(ash(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(all(page)).toHaveCount(0);
});

test("deleting a scene closes its own window only", async ({ page }) => {
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  await snow(page).getByRole("button", { name: "Delete this scene" }).click();
  await snow(page).getByRole("button", { name: "Delete scene?" }).click();
  await expect(all(page)).toHaveCount(1);
  await expect(titleIn(ash(page))).toHaveValue("Ash");
});

test("changes to a chapter wait while other things are done, also for Undo", async ({ page }) => {
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await titleIn(storm(page)).fill("The gale");
  await openScene(page, "Ash");
  await tab(page, "Text").click();
  await tab(page, "Scenes").click();
  await show(page, "Storm");
  await expect(titleIn(storm(page))).toHaveValue("The gale");

  await chooseForChapter(page, "Storm", "Delete…");
  const question = page.getByRole("dialog");
  await question.getByRole("button", { name: "Delete chapter" }).click();
  await expect(storm(page)).toHaveCount(0);
  await expect(
    page.getByRole("status").filter({ hasText: "Changes in an Inspector weren’t saved." }),
  ).toHaveCount(1);
  await chooseInMenu(page, "Undo");
  await show(page, "Storm");
  await expect(titleIn(storm(page))).toHaveValue("The gale");
  await titleIn(storm(page)).press("Enter");
  await expect(page.getByRole("button", { name: /^The gale \(/ })).toBeVisible();
});

test("two chapters have buttons that say which one they are of, and close before the Jotter", async ({
  page,
}) => {
  await button(page, "Jotter").click();
  await chooseForChapter(page, "Arrival", "Chapter Inspector");
  await button(page, "Move Chapter Inspector to the left").click();
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await expect(button(page, "Save: Chapter 1 — Arrival")).toBeVisible();
  await expect(button(page, "Cancel: Chapter 2 — Storm")).toBeVisible();
  await tab(page, "Scenes").focus();
  await page.keyboard.press("Escape");
  await expect(storm(page)).toHaveCount(0);
  await expect(button(page, "Save")).toBeVisible();
  await tab(page, "Scenes").focus();
  await page.keyboard.press("Escape");
  await expect(all(page)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Jotter", exact: true })).toBeVisible();
});

test("the page asks before it closes with changes to a chapter", async ({ page }) => {
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await titleIn(storm(page)).fill("The gale");
  const asked = page.waitForEvent("dialog");
  const leaving = page.close({ runBeforeUnload: true });
  const question = await asked;
  expect(question.type()).toBe("beforeunload");
  await question.dismiss();
  await leaving;
  await expect(titleIn(storm(page))).toHaveValue("The gale");
});

test("notes that change in the Jotter meanwhile aren't replaced without a word", async ({
  page,
}) => {
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await storm(page).getByRole("textbox", { name: "Notes on this chapter" }).fill("Mine.");
  await clickScene(page, "Rose");
  await button(page, "Jotter").click();
  const jotter = page.getByRole("region", { name: "Jotter", exact: true });
  await jotter.getByRole("button", { name: "Chapter", exact: true }).press("Enter");
  await expect(jotter.getByRole("heading", { level: 3 })).toHaveText("Storm");
  await jotter.getByRole("textbox", { name: "Jotter notes" }).fill("Theirs.");
  await expect(storm(page).getByRole("alert")).toContainText(
    "The notes of this chapter changed somewhere else meanwhile.",
  );
  await expectAccessible(page);
  await storm(page).getByRole("button", { name: "Use the newer notes" }).click();
  await expect(titleIn(storm(page))).toBeFocused();
  await expect(storm(page).getByRole("textbox", { name: "Notes on this chapter" })).toHaveText(
    "Theirs.",
  );
  await expect(storm(page).getByRole("alert")).toHaveCount(0);
});

test("another story closes them all", async ({ page }) => {
  await openScene(page, "Ash");
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await loadFile(page, { ...example(), title: "Other" } satisfies Story);
  await expect(all(page)).toHaveCount(0);
});

test("two tags stay open, and the menu of one changes only that one", async ({ page }) => {
  await openTags(page);
  await tab(page, "Threads").click();
  await button(page, "The shoe").last().click();
  // Its last step leads to another view.
  await keepAcross(window(page, "Tag Inspector"));
  await button(page, "The clock").last().click();
  const shoe = window(page, /^Tag Inspector: .*The shoe/);
  const clock = window(page, /^Tag Inspector: .*The clock/);
  await expect(clock).toBeFocused();
  await expect(shoe).toHaveCount(0);
  await clock.getByRole("combobox", { name: "Tag" }).selectOption({ label: "The coach" });
  await expect(clock).toHaveCount(0);
  const coach = window(page, /^Tag Inspector: .*The coach/);
  await expect(coach).toBeVisible();
  // It closes with this. The other one stays.
  await coach.getByRole("button", { name: "Read only its scenes" }).press("Enter");
  await expect(all(page)).toHaveCount(1);
  // On its own it has the short name.
  await expect(window(page, "Tag Inspector")).toContainText("The shoe");
});

test("closing one gives the focus back into the one that it came from, also behind another", async ({
  page,
}) => {
  await openTags(page);
  await tab(page, "Threads").click();
  await button(page, "The clock").last().click();
  await button(page, "The shoe").last().click();
  const shoe = window(page, /^Tag Inspector: .*The shoe/);
  const row = shoe.getByRole("button", { name: /Ash/ }).first();
  await row.press("Enter");
  await button(page, "Move Scene Inspector to the left").press("Enter");
  await page
    .getByRole("tablist", { name: "Inspectors on the right" })
    .getByRole("tab", { name: /The clock/ })
    .click();
  await expect(shoe).toHaveCount(0);
  await button(page, "Close Scene Inspector").press("Enter");
  await expect(row).toBeFocused();
});

test("in a narrow window each stays within the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await expect(all(page)).toHaveCount(3);
  for (const each of await all(page).all()) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    const { x, width } = await box(each);
    expect(x).toBeLessThan(280);
    expect(x + width).toBeGreaterThan(40);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("several can be told apart and read in every skin", async ({ page }) => {
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await titleIn(storm(page)).fill("The gale");
  await page.keyboard.press("Escape");
  await expect(storm(page).getByRole("alert")).toHaveText("Some changes aren’t saved.");
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await choose(page, skin);
      await expectAccessible(page);
    });
  }
});

test("a scene that is double-clicked stays open while the other one follows", async ({ page }) => {
  await clickScene(page, "Ash");
  await button(page, "Scene Inspector").press("Enter");
  await clickScene(page, "Snow");
  await row(page, "Snow").dispatchEvent("dblclick");
  await expect(titleIn(snow(page))).toBeFocused();
  await expect(inspectorTab(page, "right", "Ash")).toBeVisible();
  await clickScene(page, "Rose");
  await expect(inspectorTab(page, "right", "Ash")).toHaveCount(0);
  await expect(inspectorTab(page, "right", "Rose")).toBeVisible();
  await expect(snow(page)).toBeVisible();
  await expect(all(page)).toHaveCount(2);
});

test("each shows its notes or not, whatever the other does", async ({ page }) => {
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  const notes = (inspector: ReturnType<typeof window>) =>
    inspector.getByRole("button", { name: "Notes", exact: true });
  await show(page, "Ash");
  await notes(ash(page)).press("Enter");
  await expect(notes(ash(page))).toHaveAttribute("aria-expanded", "true");
  await show(page, "Snow");
  await expect(notes(snow(page))).toHaveAttribute("aria-expanded", "false");
  // A new one is as was chosen last.
  await openScene(page, "Rose");
  await expect(notes(window(page, /— Rose$/))).toHaveAttribute("aria-expanded", "true");
});

test("a scene opens in the same Inspector from every view, and the focus comes back to it", async ({
  page,
}) => {
  await openTags(page);
  const inspector = window(page, "Scene Inspector: Chapter 1, Scene 1 — Ash");
  const back = async (from: Locator) => {
    await expect(all(page)).toHaveCount(1);
    await expect(titleIn(inspector)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(all(page)).toHaveCount(0);
    await expect(from).toBeFocused();
  };
  const twice = async (scene: Locator, position?: { x: number; y: number }) => {
    await scene.dblclick({ position });
    await back(scene);
  };
  const bothWays = async (scene: Locator, position?: { x: number; y: number }) => {
    await twice(scene, position);
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "Scene Inspector", exact: true }).press("Enter");
    await back(scene);
  };
  const shown = page.locator('[data-scene="sash"]').first();
  // The rest of it is a field for the title.
  await bothWays(shown, { x: 100, y: 4 });
  await button(page, "Storyboard").click();
  await bothWays(shown);
  await button(page, "Detail").click();
  await button(page, "Open Ash").press("Enter");
  await back(button(page, "Open Ash"));
  await button(page, "List").click();
  await bothWays(shown);
  await tab(page, "Wheel").click();
  await bothWays(page.getByRole("option", { name: "Ash", exact: true }));
  await tab(page, "Threads").click();
  await bothWays(shown);
  await button(page, "Encounters").click();
  await bothWays(shown);
  await tab(page, "Intensity").click();
  // The three tags are equally strong there, and the last one lies on top.
  await bothWays(page.locator('[data-key="sash tcoach"]'));
  await tab(page, "Text").click();
  await twice(page.getByRole("heading", { name: "Ash", exact: true }).last());
  await expectAccessible(page);
});
