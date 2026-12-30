import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const hub = (page: Page) => page.getByRole("img", { name: /^The hub/ });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Words in the hub" });
const group = (page: Page, name: string) => dialog(page).getByRole("group", { name });
const field = (page: Page, name: string) =>
  dialog(page).getByRole("textbox", { name, exact: true });
const FIRST =
  "The hub. Story: Cinder. Contrasts: Order, Ignorance, Chaos, Enlightenment, Familiar, Unfamiliar, Death, Life.";

const wedges = (page: Page) =>
  page
    .getByRole("option")
    .locator("> path")
    .evaluateAll((paths) => paths.map((path) => path.getAttribute("d")));

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(hub(page)).toHaveAccessibleName(FIRST);
  // The words of a new story are never made smaller.
  await expect(hub(page).locator("text:not([y], [font-size='13'], [font-size='14'])")).toHaveCount(
    0,
  );
  await page.clock.runFor(1000);
});

test("the words of the hub are changed, and the scenes stay where they are", async ({ page }) => {
  const before = await wedges(page);
  expect(before.length).toBe(5);
  await button(page, "Hub").click();
  await expect(field(page, "Stage 1")).toHaveValue("You");
  await expectAccessible(page);
  await field(page, "Stage 1").fill("Home");
  await field(page, "Stage 8").fill("  ");
  await field(page, "Bottom left").fill("Loss");
  await field(page, "Bottom").fill("Night");
  await button(page, "Save").click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, "Hub")).toBeFocused();
  await expect(hub(page)).toHaveAccessibleName(
    "The hub. Story: Cinder. Stages: Home, Need, Go, Search, Find, Take, Return, Untitled. Contrasts: Order, Ignorance, Night, Enlightenment, Familiar, Unfamiliar, Loss, Life.",
  );
  await expect(hub(page)).toContainText("NIGHT");
  expect(await wedges(page)).toEqual(before);
  await expectAccessible(page);

  // They are part of the story.
  await page.clock.runFor(5000);
  await page.reload();
  await expect(hub(page)).toHaveAccessibleName(/Home, Need.*Night.*Loss/);
});

test("circles can be hidden, one Undo brings all back, and so does the reset", async ({ page }) => {
  await button(page, "Hub").click();
  await group(page, "Journey").getByRole("checkbox").check();
  await group(page, "Axes").getByRole("checkbox").check();
  await field(page, "Top left").fill("Dawn");
  await page.keyboard.press("Enter");
  await expect(hub(page)).toHaveAccessibleName(
    "The hub. Story: Cinder. Contrasts: Familiar, Unfamiliar, Death, Dawn.",
  );
  await expect(hub(page).locator("rect")).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await expect(hub(page)).toHaveAccessibleName(FIRST);
  await chooseInMenu(page, "Redo");
  await expect(hub(page)).toHaveAccessibleName(/^The hub. Story: Cinder. Contrasts: Familiar/);

  await button(page, "Hub").click();
  await button(page, "Reset to default").click();
  await expect(field(page, "Top left")).toHaveValue("Life");
  await expect(group(page, "Journey").getByRole("checkbox")).not.toBeChecked();
  // Only in the window, until it is saved.
  await expect(page.locator("svg [aria-label^='The hub']")).toHaveAttribute("aria-label", /Dawn/);
  await button(page, "Save").click();
  await expect(hub(page)).toHaveAccessibleName(FIRST);
});

test("nothing changes until Save", async ({ page }) => {
  const leave = [
    () => button(page, "Cancel").click(),
    () => page.keyboard.press("Escape"),
    () => page.mouse.click(5, 5),
  ];
  for (const away of leave) {
    await button(page, "Hub").click();
    await expect(field(page, "Stage 2")).toHaveValue("Need");
    await field(page, "Stage 2").fill("Want");
    await away();
    await expect(dialog(page)).toHaveCount(0);
    await expect(hub(page)).toHaveAccessibleName(FIRST);
  }
});

test("long words stay inside the hub", async ({ page }) => {
  await button(page, "Hub").click();
  await field(page, "Stage 3").fill("Crossing the threshold");
  await field(page, "Right").fill("Everything that nobody has told them yet");
  await button(page, "Save").click();
  const stages = hub(page).locator("g");
  const [pill, word] = await Promise.all([
    stages.nth(2).locator("rect").boundingBox(),
    stages.nth(2).locator("text").boundingBox(),
  ]);
  expect(word?.width).toBeLessThan(pill?.width ?? 0);
  await expect(stages.nth(2)).toContainText("…");
  await expect(hub(page)).toContainText("EVERYTHING");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });

  test("the words are changed by touch", async ({ page }) => {
    await button(page, "Hub").tap();
    await field(page, "Stage 1").fill("Home");
    await expectAccessible(page);
    await button(page, "Save").tap();
    await expect(hub(page)).toHaveAccessibleName(/Stages: Home/);
  });
});
