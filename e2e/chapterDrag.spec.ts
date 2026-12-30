import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { gripAt } from "./wheelGrip.ts";
import { expectSaid } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const bands = (page: Page) =>
  page.getByRole("toolbar", { name: "Chapters", exact: true }).getByRole("button");
const band = (page: Page, name: string) => bands(page).filter({ hasText: name });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const marker = (page: Page) => page.locator("[data-landing-chapter]");
const rotate = (page: Page) => page.getByRole("slider", { name: "Rotate" });

async function expectOrder(page: Page, chapters: string[], scenes: string[]) {
  await expect(bands(page)).toHaveText(chapters.map((name) => new RegExp(name)));
  const placed = page
    .getByRole("group", { name: "Placed scenes", exact: true })
    .getByRole("option");
  await expect(placed).toHaveCount(scenes.length);
  for (const [i, name] of scenes.entries()) {
    // oxlint-disable-next-line no-await-in-loop -- in their order
    await expect(placed.nth(i)).toHaveAccessibleName(name);
  }
}
const FIRST = [
  ["Arrival", "Storm", "Home"],
  ["Ash", "Snow", "Rose"],
] satisfies [string[], string[]];
const MOVED = [
  ["Storm", "Arrival", "Home"],
  ["Rose", "Ash", "Snow"],
] satisfies [string[], string[]];

/** Takes hold of the first and goes over the other, without letting go. */
async function carry(page: Page, from: Locator, over: Locator) {
  const [start, end] = [
    await from.locator("text").first().boundingBox(),
    await over.locator("text").first().boundingBox(),
  ];
  if (!start || !end) throw new Error("Not on the page");
  const middle = [start.x + start.width / 2, start.y + start.height / 2] as const;
  // A scene is held by its grip, and a chapter anywhere.
  const isScene = (await from.getAttribute("role")) === "option";
  const [x, y] = isScene ? await gripAt(page, middle) : middle;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 10, y + 10);
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 4 });
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1300 });
  await openScenes(page, example());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expectOrder(page, ...FIRST);
});

test("a chapter is dragged by its band, with all its scenes, in one step", async ({ page }) => {
  await carry(page, band(page, "Storm"), scene(page, "Ash"));
  await expect(marker(page)).toHaveAttribute("data-landing-chapter", "before");
  await expect(page.getByText("Before Arrival")).toBeVisible();
  // No hint of where a new scene would come, although the pointer went over the edges of scenes.
  await expect(page.locator("[data-landing], [data-landing-in]")).toHaveCount(0);
  await expectOrder(page, ...FIRST);
  await page.mouse.up();
  await expectOrder(page, ...MOVED);
  await expectSaid(page, "Storm moved: chapter 1 of 3.");
  await expect(marker(page)).toHaveCount(0);
  await expect(rotate(page)).toHaveValue("0");
  await expectAccessible(page);
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await expect(page.getByRole("row")).toHaveText([/Rose/, /Ash/, /Snow/, /Fog/, /Mist/]);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await chooseInMenu(page, "Undo");
  await expectOrder(page, ...FIRST);
});

test("Escape and a drop where nothing lands leave the chapters as they are", async ({ page }) => {
  await carry(page, band(page, "Storm"), scene(page, "Ash"));
  await expect(marker(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(marker(page)).toHaveCount(0);
  await page.mouse.up();
  await expectOrder(page, ...FIRST);
  // Over its own scene.
  await carry(page, band(page, "Storm"), scene(page, "Rose"));
  await expect(page.getByText("Nowhere")).toBeVisible();
  await page.mouse.up();
  await expectOrder(page, ...FIRST);
});

test("a scene still moves alone, and the rim only turns the wheel", async ({ page }) => {
  await carry(page, scene(page, "Rose"), scene(page, "Ash"));
  await expect(marker(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(bands(page)).toHaveText([/Arrival/, /Storm/, /Home/]);
  await expect(band(page, "Arrival")).toHaveAccessibleName("Arrival, 3 scenes");
  const wheel = await page.getByRole("group", { name: "Wheel", exact: true }).boundingBox();
  if (!wheel) throw new Error("Not on the page");
  const [x, y] = [wheel.x + wheel.width / 2, wheel.y + wheel.height / 2];
  const radius = (551 / 1140) * wheel.width;
  await page.mouse.move(x + radius, y);
  await page.mouse.down();
  await page.mouse.move(x + radius * Math.SQRT1_2, y + radius * Math.SQRT1_2, { steps: 4 });
  await expect(marker(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(rotate(page)).toHaveValue("45");
  await expect(bands(page)).toHaveText([/Arrival/, /Storm/, /Home/]);
});

test("the keys move a chapter by one place, and stay on it", async ({ page }) => {
  await band(page, "Storm").focus();
  await page.keyboard.press("ControlOrMeta+ArrowLeft");
  await expectOrder(page, ...MOVED);
  await expectSaid(page, "Storm moved: chapter 1 of 3.");
  await expect(band(page, "Storm")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+ArrowLeft");
  await expectOrder(page, ...MOVED);
  await page.keyboard.press("ControlOrMeta+ArrowRight");
  await expectOrder(page, ...FIRST);
  await expect(band(page, "Storm")).toBeFocused();
});
