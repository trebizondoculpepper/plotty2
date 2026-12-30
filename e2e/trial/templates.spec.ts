import { expectAutosaved } from "../autosaved.ts";
import { expectTitle, rename } from "../storyTitle.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "../accessible.ts";
import { guidance, guidanceLink, stages } from "../guidance.ts";
import { chooseInMenu, openBlank } from "../open.ts";

const screen = (page: Page) => page.getByRole("dialog", { name: "New story" });
const card = (page: Page, name: string) => screen(page).getByRole("radio", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const beats = (page: Page) => screen(page).getByRole("region", { name: /begins with$/ });
const column = (page: Page, name: string) =>
  page.getByRole("region", { name: new RegExp(`^${name} \\(`) }).getByRole("row");

test("a story starts from a template, chosen with the keys, and is ready to be changed", async ({
  page,
}) => {
  await page.goto("./");
  await expect(card(page, "Completely blank")).toBeChecked();
  await expect(beats(page)).toHaveCount(0);
  await page.keyboard.type("Cinder");
  await page.keyboard.press("Tab");
  await expect(card(page, "Completely blank")).toBeFocused();
  // The first template comes after all the examples.
  const cards = await screen(page).getByRole("radio").all();
  for (const next of cards.slice(1)) {
    await page.keyboard.press("ArrowDown");
    await expect(next).toBeChecked();
    if (await card(page, "Trial walk").isChecked()) break;
  }
  await expect(card(page, "Trial walk")).toBeChecked();
  await expect(card(page, "Trial walk")).toHaveAccessibleDescription(
    "Someone goes out and comes back. 3 beats.",
  );
  await expect(beats(page).getByRole("listitem")).toHaveText([
    "The door. Why go out at all?",
    "The hill. What can be seen from there?",
    "The gate. What is different at home?",
  ]);
  await page.keyboard.press("ArrowDown");
  await expect(card(page, "Trial play")).toBeFocused();
  await expect(beats(page).getByRole("heading")).toHaveText(["Day", "Night"]);
  await expect(beats(page)).toContainText("This is only a start. You can change all of it.");
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(screen(page)).toHaveCount(0);
  await expectTitle(page, "Cinder");
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await expect(column(page, "Day")).toHaveCount(2);
  await expect(column(page, "Night")).toHaveCount(1);
  await page.reload();
  await expectTitle(page, "Cinder");
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await expect(column(page, "Night")).toHaveCount(1);
});

test("a template chooses the first guide, and what the author chooses after that stays", async ({
  page,
}) => {
  await page.goto("./");
  await card(page, "Trial walk").check();
  await button(page, "Create story").click();
  await page.getByRole("tab", { name: "Wheel", exact: true }).click();
  await expect(stages(page).getByRole("button")).toHaveCount(12);
  const wedges = page.locator("[data-scene] > path, [data-band] > path");
  const shapes = () => wedges.evaluateAll((all) => all.map((path) => path.getAttribute("d")));
  const before = await shapes();
  expect(before.length).toBeGreaterThan(3);

  await page.getByRole("tab", { name: "Story", exact: true }).click();
  await expect(guidance(page)).toHaveValue("heros-journey");
  await guidance(page).selectOption("story-circle");
  await page.getByRole("tab", { name: "Wheel", exact: true }).click();
  await expect(stages(page).getByRole("button")).toHaveCount(8);
  expect(await shapes()).toEqual(before);

  await page.getByRole("tab", { name: "Story", exact: true }).click();
  await guidance(page).selectOption("Off");
  await page.getByRole("tab", { name: "Wheel", exact: true }).click();
  await expect(guidanceLink(page)).toBeVisible();
  expect(await shapes()).toEqual(before);
  await expectAutosaved(page);
  await page.reload();
  await expect(guidanceLink(page)).toBeVisible();
  await expect(stages(page)).toHaveCount(0);

  await chooseInMenu(page, "New story");
  await card(page, "Trial walk").check();
  await button(page, "Create story").click();
  await page.getByRole("tab", { name: "Wheel", exact: true }).click();
  await expect(stages(page).getByRole("button")).toHaveCount(12);
});

test("without a name it is kept too, and Undo brings the story from before back", async ({
  page,
}) => {
  await openBlank(page);
  await rename(page, "Mine");
  await chooseInMenu(page, "New story");
  await card(page, "Trial errand").click();
  await expect(beats(page)).toContainText("What it depends on: The reader has to want the thing");
  const link = screen(page).getByRole("link", { name: "Read more about Trial errand" });
  await expect(link).toHaveAttribute("href", "https://example.com/errand");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noreferrer");
  // One without a page about it has no link.
  await expect(screen(page).getByRole("link", { name: /Trial play/ })).toHaveCount(0);
  await screen(page).getByRole("button", { name: "Create story" }).click();
  await expectTitle(page, "");
  await expectAutosaved(page);
  await button(page, "Undo").click();
  await expectTitle(page, "Mine");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });

  test("a template is chosen by touch, and Create story stays in sight", async ({ page }) => {
    await page.goto("./");
    await screen(page).getByText("Trial errand").tap();
    await expect(card(page, "Trial errand")).toBeChecked();
    await expectAccessible(page);
    await expect(screen(page).getByRole("button", { name: "Create story" })).toBeInViewport({
      ratio: 1,
    });
    await screen(page).getByRole("button", { name: "Create story" }).tap();
    await page.getByRole("tab", { name: "Scenes", exact: true }).tap();
    await expect(column(page, "Chapter 1")).toHaveCount(2);
  });
});
