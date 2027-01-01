import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { jotter, newNote } from "./jotterNotes.ts";
import { example, openScenes } from "./scenes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const lane = (page: Page, tag: string) => page.getByRole("region", { name: tag, exact: true });
const box = (page: Page, tag: string, title: string) =>
  lane(page, tag).getByRole("button", { name: new RegExp(`— ${title}`) });
const dot = (page: Page, title: string) =>
  page
    .getByRole("group", { name: "Encounters", exact: true })
    .getByRole("button", { name: new RegExp(`${title}$`) });
const editTitle = (page: Page) =>
  page.getByRole("region", { name: "Scene Inspector" }).getByRole("textbox", { name: "Title" });
const menu = (page: Page) => page.getByRole("menu", { name: "Scene", exact: true });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const about = (page: Page) => page.getByRole("region", { name: "This view" });

/** The shoe is in all four scenes, and the clock in Ash, Rose and Fog. */
function tagged(): Story {
  const story = example();
  const look = { type: "thing" as const, icon: "", description: "", otherNames: [], notes: "" };
  const link = (tag: string) => ({ tag, intensity: 1, role: "" });
  return {
    ...story,
    tags: [
      { ...look, id: "tshoe", name: "Shoe", color: "#1565c0" },
      { ...look, id: "tclock", name: "Clock", color: "#aa3333" },
    ],
    scenes: story.scenes.map((one) => ({
      ...one,
      tags: one.title === "Snow" ? [link("tshoe")] : [link("tshoe"), link("tclock")],
    })),
  };
}

async function open(page: Page) {
  await openScenes(page, tagged());
  await page.getByRole("tab", { name: "Threads" }).click();
}

async function expectSelected(scenes: readonly Locator[], which: readonly boolean[]) {
  await Promise.all(
    scenes.map((scene, i) => expect(scene).toHaveAttribute("aria-pressed", String(which[i]))),
  );
}

test("the focus shows on one of two boxes of a selected scene", async ({ page }) => {
  await open(page);
  const [shoe, clock] = ["Shoe", "Clock"].map((tag) => box(page, tag, "Rose"));
  await shoe.click();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowRight");
  await expect(shoe).toBeFocused();
  await expectSelected([shoe, clock], [true, true]);
  const ring = (scene: Locator) => scene.evaluate((each) => getComputedStyle(each).outlineOffset);
  expect([await ring(shoe), await ring(clock)]).toEqual(["5px", "1px"]);
});

test("Shift starts from the focus when the range began in another lane", async ({ page }) => {
  await open(page);
  await box(page, "Shoe", "Snow").click();
  await box(page, "Shoe", "Rose").click({ modifiers: ["Shift"] });
  const clock = ["Ash", "Rose", "Fog"].map((title) => box(page, "Clock", title));
  await clock[1].focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expectSelected(clock, [false, true, true]);
  await expect(clock[2]).toBeFocused();
});

test("with nothing selected, Shift and an arrow select one scene", async ({ page }) => {
  await open(page);
  const clock = ["Ash", "Rose", "Fog"].map((title) => box(page, "Clock", title));
  await clock[0].focus();
  await page.keyboard.press("Shift+ArrowLeft");
  await expectSelected(clock, [false, false, false]);
  await expect(box(page, "Clock", "Mist")).toHaveAttribute("aria-pressed", "true");
  await expect(lane(page, "Clock").locator('[aria-pressed="true"]')).toHaveCount(1);
});

test("on a Mac, Control and a click open the menu, and select one scene", async ({ page }) => {
  test.skip(process.platform !== "darwin", "Elsewhere this click takes a scene in or out.");
  await open(page);
  await box(page, "Shoe", "Ash").click();
  await box(page, "Shoe", "Rose").click({ modifiers: ["Control"] });
  await expect(menu(page)).toBeVisible();
  await expect(box(page, "Shoe", "Rose")).toHaveAttribute("aria-pressed", "true");
  await expect(box(page, "Shoe", "Ash")).toHaveAttribute("aria-pressed", "false");
});

test("in Threads a scene is selected in every lane, and the keys stay in theirs", async ({
  page,
}) => {
  await open(page);
  const shoe = ["Ash", "Snow", "Rose", "Fog"].map((title) => box(page, "Shoe", title));
  const clock = ["Ash", "Rose", "Fog"].map((title) => box(page, "Clock", title));
  await clock[1].click();
  await expectSelected(shoe, [false, false, true, false]);
  await expectSelected(clock, [false, true, false]);
  await expect(about(page)).toContainText("Rose");
  await expect(editTitle(page)).toHaveCount(0);
  await expectAccessible(page);

  // In this lane Fog is next to Rose, and Ash is before it. Snow is in the other one.
  await page.keyboard.press("ArrowLeft");
  await expect(clock[0]).toBeFocused();
  await clock[2].click({ modifiers: ["Shift"] });
  await expectSelected(shoe, [true, false, true, true]);
  await clock[1].click({ modifiers: ["ControlOrMeta"] });
  await expectSelected(clock, [true, false, true]);
  await page.keyboard.press("Escape");
  await expectSelected(shoe, [false, false, false, false]);

  await clock[1].dblclick();
  await expect(editTitle(page)).toHaveValue("Rose");
  await button(page, "Close Scene Inspector").click();
  await expect(clock[1]).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(editTitle(page)).toHaveValue("Rose");
  await page.keyboard.press("Escape");
  await expect(clock[1]).toBeFocused();
});

test("in Encounters the same gestures select and open", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "Encounters" }).click();
  const dots = ["Ash", "Snow", "Rose", "Fog"].map((title) => dot(page, title));
  await dots[0].click();
  await expectSelected(dots, [true, false, false, false]);
  await expect(editTitle(page)).toHaveCount(0);
  await expect(page.getByRole("tooltip")).toContainText("Ash");
  await dots[2].click({ modifiers: ["Shift"] });
  await expectSelected(dots, [true, true, true, false]);
  await dots[1].click({ modifiers: ["ControlOrMeta"] });
  await expectSelected(dots, [true, false, true, false]);
  await expectAccessible(page);
  // The pop-up goes first, and then the selection.
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expectSelected(dots, [true, false, true, false]);
  await page.keyboard.press("Escape");
  await expectSelected(dots, [false, false, false, false]);
  await page.keyboard.press("Space");
  await expectSelected(dots, [false, true, false, false]);
  await page.keyboard.press("Shift+ArrowRight");
  await expectSelected(dots, [false, true, true, false]);
  await page.keyboard.press("ControlOrMeta+Space");
  await expectSelected(dots, [false, true, false, false]);
  await page.keyboard.press("ControlOrMeta+Space");
  // Threads has the same scenes, and so the same selection.
  await page.getByRole("tab", { name: "Threads" }).click();
  await expect(box(page, "Clock", "Rose")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: "Encounters" }).click();
  await dots[3].dblclick();
  await expect(editTitle(page)).toHaveValue("Fog");
});

test("the scene menu opens in both views, and gives the focus back", async ({ page }) => {
  await open(page);
  const inLane = box(page, "Clock", "Rose");
  await inLane.click({ button: "right" });
  for (const name of ["Scene Inspector", "Jotter", "Stamps"]) {
    // One after the other is as good here.
    // oxlint-disable-next-line no-await-in-loop
    await expect(item(page, name)).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);
  await expect(inLane).toBeFocused();
  await page.keyboard.press("Shift+F10");
  await item(page, "Jotter").press("Enter");
  await expect(page.getByRole("region", { name: "Jotter", exact: true })).toContainText("Rose");
  await page.keyboard.press("Escape");
  await expect(inLane).toBeFocused();

  await page.getByRole("tab", { name: "Encounters" }).click();
  await dot(page, "Snow").click({ button: "right" });
  await item(page, "Scene Inspector").click();
  await expect(editTitle(page)).toHaveValue("Snow");
  await button(page, "Close Scene Inspector").click();
  await expect(dot(page, "Snow")).toBeFocused();

  // A key does to it what it does in Scenes, and Undo takes it back.
  await page.keyboard.press("Delete");
  await expect(dot(page, "Snow")).toHaveCount(0);
  await expect(dot(page, "Rose")).toBeFocused();
  await button(page, "Undo").last().click();
  await expect(dot(page, "Snow")).toBeFocused();
});

test("the row above Threads has the scene and its actions, and no other buttons", async ({
  page,
}) => {
  await openScenes(page, tagged());
  await button(page, "Stamps").click();
  await page.getByRole("tab", { name: "Threads" }).click();
  await expect(about(page).getByRole("button")).toHaveText(["Scene actions"]);
  // A window from another view closes too, and the focus stays on the page.
  const stamps = page.getByRole("region", { name: "Stamps", exact: true });
  await stamps.getByRole("button", { name: "Close Stamps", exact: true }).click();
  await expect(stamps).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Threads" })).toBeFocused();

  await box(page, "Clock", "Rose").click();
  await expect(about(page)).toContainText("Rose");
  await expect(about(page).getByRole("button")).toHaveCount(2);
  await button(page, "Scene actions").press("Enter");
  await item(page, "Jotter").press("Enter");
  await jotter(page).getByRole("button", { name: "Add note on Rose" }).press("Enter");
  const note = newNote(jotter(page));
  await note.fill("Half a thought");
  // The words stay, and so do the buttons of other views.
  await page.getByRole("tab", { name: "Scenes" }).click();
  await expect(note).toHaveText("Half a thought");
  await expect(about(page).getByRole("button", { name: "Jotter", exact: true })).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("a tap selects, and a long press opens the menu", async ({ page }) => {
    await open(page);
    await box(page, "Clock", "Rose").tap();
    await expect(box(page, "Shoe", "Rose")).toHaveAttribute("aria-pressed", "true");
    await expect(editTitle(page)).toHaveCount(0);
    await page.getByRole("tab", { name: "Encounters" }).tap();
    await dot(page, "Ash").dispatchEvent("pointerdown", { button: 0, clientX: 60, clientY: 300 });
    await item(page, "Scene Inspector").tap();
    await expect(editTitle(page)).toHaveValue("Ash");
  });
});
