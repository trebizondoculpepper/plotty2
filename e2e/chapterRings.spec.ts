import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { SIZE } from "../src/features/wheel/geometry.ts";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectSaid } from "./byName.ts";
import { bands, carry, expectOrder } from "./chaptersOnWheel.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const band = (page: Page, name: string) => bands(page).filter({ hasText: name });
const outside = (page: Page) =>
  page.getByRole("toolbar", { name: "Unplaced chapters" }).getByRole("button");
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const marker = (page: Page) => page.locator("[data-landing-chapter]");
const FIRST = [
  ["Arrival", "Storm", "Home"],
  ["Ash", "Snow", "Rose"],
] satisfies [string[], string[]];

test.use({ viewport: { width: 1300, height: 1300 } });

const RING = 400;
const TRACK = 500;

/** A point of the wheel, by its distance from the middle and its angle from the top. */
async function onWheel(page: Page, distance: number, angle: number) {
  const box = await page.getByRole("group", { name: "Wheel", exact: true }).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const [radius, radians] = [(distance * box.width) / SIZE, (angle * Math.PI) / 180];
  return [
    box.x + box.width / 2 + radius * Math.sin(radians),
    box.y + box.height / 2 - radius * Math.cos(radians),
  ] as const;
}

/** The scene that stands at an angle of the outer ring. */
async function sceneAt(page: Page, angle: number) {
  const place = await onWheel(page, TRACK, angle);
  return page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y)?.closest('[role="option"]')?.ariaLabel,
    place,
  );
}

/** Drops what is held, after a look at where it would land. */
async function drop(page: Page, words: string) {
  await expect(page.locator("small").getByText(words, { exact: true })).toBeVisible();
  await page.mouse.up();
  await expect(page.locator('[data-moving="true"], [data-dnd-dragging]')).toHaveCount(0);
}

async function markdown(page: Page) {
  const waiting = page.waitForEvent("download");
  await chooseInMenu(page, "Export Markdown");
  const dialog = page.getByRole("dialog", { name: "Export Markdown" });
  await dialog.getByRole("button", { name: "Export" }).press("Enter");
  const file = await (await waiting).path();
  return readFile(file, "utf8");
}

/** The example, with two scenes in the unplaced Cut. */
function withCut(): Story {
  const plain = example();
  const like = { ...plain.scenes[0], chapter: "ccut" };
  return {
    ...plain,
    unplacedChapters: [{ id: "ccut", title: "Cut", color: null, notes: "" }],
    scenes: [
      ...plain.scenes,
      { ...like, id: "spumpkin", title: "Pumpkin" },
      { ...like, id: "smouse", title: "Mouse" },
    ],
  };
}

test("a chapter leaves the book for a place on the outer ring, and comes back, each in one step", async ({
  page,
}) => {
  await page.clock.install();
  await openScenes(page, withCut());
  await page.getByRole("tab", { name: "Wheel" }).click();
  const cut = outside(page).filter({ hasText: "Cut" });
  await expect(outside(page)).toHaveText([/Cut/]);

  await carry(page, band(page, "Arrival"), await onWheel(page, TRACK, 200));
  await expect(marker(page)).toHaveAttribute("data-landing-chapter", "outside");
  await drop(page, "Unplaced");
  await expectSaid(page, "Arrival moved: unplaced chapter 2 of 2.");
  await expectOrder(page, ["Storm", "Home"], ["Rose"]);
  await expect(outside(page)).toHaveText([/Cut/, /Arrival/]);
  await expect(outside(page).last()).toHaveAccessibleName("Unplaced: Arrival, 2 scenes");
  await expect(outside(page).last()).toBeFocused();
  // Both of its scenes stand there in their order, from where it was dropped.
  await expect(scene(page, "Ash")).toHaveAccessibleDescription(/1 of 2 in the unplaced Arrival/);
  await expect(scene(page, "Snow")).toHaveAccessibleDescription(/2 of 2 in the unplaced Arrival/);
  expect(await sceneAt(page, 200)).toBe("Ash");
  await expectAccessible(page);
  const without = await markdown(page);
  expect(without).toContain("Rose");
  expect(without).not.toContain("Snow");

  // The same way back, and then the other one.
  await page.clock.runFor(1000);
  await carry(page, outside(page).last(), await onWheel(page, RING, 60));
  await drop(page, "Before Storm");
  await expectSaid(page, "Arrival moved: chapter 1 of 3.");
  await expectOrder(page, ...FIRST);
  await expect(band(page, "Arrival")).toBeFocused();
  expect(await markdown(page)).toContain("Snow");

  await page.clock.runFor(1000);
  await carry(page, cut, await onWheel(page, RING, 250));
  await drop(page, "Before Storm");
  await expectOrder(
    page,
    ["Arrival", "Cut", "Storm", "Home"],
    ["Ash", "Snow", "Pumpkin", "Mouse", "Rose"],
  );
  await expect(band(page, "Cut")).toBeFocused();

  await chooseInMenu(page, "Undo");
  await expectOrder(page, ...FIRST);
  await expect(cut).toHaveCount(1);
  await chooseInMenu(page, "Undo");
  await expectOrder(page, ["Storm", "Home"], ["Rose"]);
  await chooseInMenu(page, "Undo");
  await expectOrder(page, ...FIRST);
  await expect(outside(page)).toHaveText([/Cut/]);
});

test("beside another unplaced chapter it is next to it in the lists as well", async ({ page }) => {
  await openScenes(page, withCut());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await carry(page, band(page, "Storm"), scene(page, "Pumpkin"));
  await drop(page, "Unplaced, before Cut");
  await expect(outside(page)).toHaveText([/Storm/, /Cut/]);
  // Along the ring its place in the lists stays.
  await carry(page, outside(page).first(), await onWheel(page, TRACK, 250));
  await drop(page, "Unplaced");
  await expect(outside(page)).toHaveText([/Storm/, /Cut/]);
  await carry(page, outside(page).first(), await onWheel(page, TRACK, 120));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(marker(page)).toHaveCount(0);
  await expect(outside(page)).toHaveText([/Storm/, /Cut/]);
});

test("a chapter alone in its ring stays, its scene moves by itself, and another can come beside it", async ({
  page,
}) => {
  const story = withCut();
  await openScenes(page, {
    ...story,
    chapters: story.chapters.slice(0, 1),
    scenes: story.scenes.filter(({ chapter, title }) => chapter === "ccut" || title === "Ash"),
  });
  await page.getByRole("tab", { name: "Wheel" }).click();
  // Alone in its ring, neither has a band to drag. Its scene has its grip.
  await expect(scene(page, "Ash")).toBeVisible();
  await expect(bands(page)).toHaveCount(0);
  await expect(outside(page)).toHaveCount(0);
  await carry(page, scene(page, "Ash"), await onWheel(page, TRACK, 200));
  await page.mouse.up();
  await expect(scene(page, "Ash")).toHaveAccessibleDescription(/unplaced/i);
  await expect(outside(page)).toHaveText([/Cut/]);
  // The chapter is still in the book, and another can go there beside it.
  await carry(page, outside(page), await onWheel(page, RING, 270));
  await drop(page, "After Arrival");
  await expectOrder(page, ["Arrival", "Cut"], ["Pumpkin", "Mouse"]);
});

test("without dragging, “Move to…” puts it at any angle of the outer ring", async ({ page }) => {
  await openScenes(page, withCut());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await outside(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Move t");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Move “Cut”" });
  const angle = dialog.getByRole("spinbutton", { name: /^Track angle/ });
  await angle.focus();
  await page.keyboard.type("200");
  await expectAccessible(page);
  // In the book there is no such place.
  await dialog.getByRole("combobox", { name: "Where" }).selectOption("In the book");
  await expect(angle).toHaveCount(0);
  await dialog.getByRole("combobox", { name: "Where" }).selectOption("Unplaced");
  await expect(angle).toHaveValue("200");
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(angle).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 1300, height: 1300 });
  await angle.press("Enter");
  await expectSaid(page, "Cut moved: unplaced chapter 1 of 1.");
  await expect(outside(page)).toBeFocused();
  await expect(outside(page)).toHaveAccessibleName("Unplaced: Cut, 2 scenes");
  await expect.poll(() => sceneAt(page, 200)).toBe("Pumpkin");
  expect(await sceneAt(page, 214)).toBe("Mouse");
  await chooseInMenu(page, "Undo");
  await expect.poll(() => sceneAt(page, 200)).toBeUndefined();
});
