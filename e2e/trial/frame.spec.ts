import { expectTitle, rename, titleField } from "../storyTitle.ts";
import { expect, test, type Page } from "@playwright/test";
import { tabTo } from "../byName.ts";
import { chooseInMenu, openBlank } from "../open.ts";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });

test.beforeEach(async ({ page }) => {
  await openBlank(page);
});

test("tabs stand in the order of their places, and the page opens on the view that says so", async ({
  page,
}) => {
  // The trial views have the lowest numbers, and the real ones follow.
  const names = await page.getByRole("tab").allTextContents();
  expect(names.slice(0, 3)).toEqual(["Trial notes", "Trial scenes", "Trial broken"]);
  await expect(tab(page, "Trial scenes")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Trial scenes" })).toContainText("Scenes: 0");
});

test("the title shows in the field, the browser's tab and the views", async ({ page }) => {
  await expectTitle(page, "");
  await expect(page).toHaveTitle("Plotty: Untitled plot");
  await rename(page, "The Ball");
  await expect(page).toHaveTitle("Plotty: The Ball");
  await tab(page, "Trial notes").click();
  await expect(page.getByRole("tabpanel")).toContainText("“The Ball” has 0 scenes.");
  await rename(page, "  ");
  await expect(page).toHaveTitle("Plotty: Untitled plot");
});

test("the story stays as it is while the views change", async ({ page }) => {
  await rename(page, "The Ball");
  await page.getByRole("button", { name: "Add a scene" }).click();
  await page.getByRole("button", { name: "Add a scene" }).click();
  await tab(page, "Trial notes").click();
  await expect(page.getByRole("tabpanel", { name: "Trial notes" })).toContainText(
    "“The Ball” has 2 scenes.",
  );
  await tab(page, "Trial scenes").click();
  await expect(page.getByRole("tabpanel")).toContainText("Scenes: 2");
  await expectTitle(page, "The Ball");
});

test("the keyboard alone reaches every view and the title", async ({ page }) => {
  const last = await page.getByRole("tab").last().innerText();
  await expect(tab(page, "Trial scenes")).toBeFocused();
  for (const [key, name] of [
    ["ArrowLeft", "Trial notes"],
    ["ArrowLeft", last],
    ["ArrowRight", "Trial notes"],
    ["End", last],
    ["Home", "Trial notes"],
    ["ArrowRight", "Trial scenes"],
    ["ArrowRight", "Trial broken"],
    ["ArrowRight", "Trial text"],
    ["ArrowRight", "Setup"],
  ]) {
    await page.keyboard.press(key);
    await expect(tab(page, name)).toBeFocused();
    await expect(page.getByRole("tabpanel", { name })).toBeVisible();
  }
  for (const control of [page.getByRole("button", { name: "Menu" })]) {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
  }
  await tabTo(page, titleField(page));
  // In the field, the same keys belong to the text.
  await page.keyboard.type("Bal");
  await page.keyboard.press("Home");
  await page.keyboard.type("The ");
  await expectTitle(page, "The Bal");
  await expect(tab(page, "Setup")).toHaveAttribute("aria-selected", "true");
});

test("a view that fails says so, and the rest of the page still works", async ({ page }) => {
  await rename(page, "The Ball");
  await tab(page, "Trial broken").click();
  await expect(page.getByRole("alert")).toContainText("Trial broken can’t be shown");
  await expectTitle(page, "The Ball");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByRole("button", { name: "Technical details: Trial broken" }).click();
  const details = page.getByRole("textbox", { name: "Text of the technical details" });
  await expect(details).toHaveValue(/^Code: \S+\nOperation: show a part.*\nPart: Trial broken\n/);
  await expect(details).not.toHaveValue(/Ball/);
  const technical = await details.inputValue();

  await tab(page, "Trial scenes").click();
  await page.getByRole("button", { name: "Add a scene" }).click();
  await tab(page, "Trial broken").click();
  await expect(page.getByRole("tabpanel")).toContainText("Repaired");

  // It can still be looked up, once for all the tries.
  await chooseInMenu(page, "History");
  const row = page
    .getByRole("dialog", { name: "History" })
    .getByRole("listitem")
    .filter({ hasText: "Trial broken couldn’t be shown. 2 times since" });
  await row.getByRole("button", { name: /^Technical details: Trial broken/ }).click();
  const [kept, places] = [await row.getByRole("textbox").inputValue(), /Places[^]*$/];
  expect(kept).toContain("\nPart: Trial broken\n");
  expect(places.exec(kept)?.[0]).toBe(places.exec(technical)?.[0]);
});

test("a story that comes back to a view that fails still opens", async ({ page }) => {
  await rename(page, "The Ball");
  await tab(page, "Trial broken").click();
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("Trial broken can’t be shown");
  await expectTitle(page, "The Ball");
  await tab(page, "Trial scenes").click();
  await expect(page.getByRole("tabpanel")).toContainText("Scenes: 0");
});

test("the tabs stay at the top while the page scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 400 });
  await page.addStyleTag({ content: "main { height: 2000px }" });
  await page.mouse.move(400, 150);
  await page.mouse.wheel(0, 1000);
  await expect(page.getByRole("region", { name: "Chapters", exact: true })).not.toBeInViewport();
  await expect(tab(page, "Trial notes")).toBeInViewport({ ratio: 1 });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("every tab can be reached by touch, and the page doesn't scroll sideways", async ({
    page,
  }) => {
    for (const name of ["Trial notes", "Trial broken", "Trial scenes"]) {
      await expect(tab(page, name)).toBeInViewport({ ratio: 1 });
      await tab(page, name).tap();
      await expect(page.getByRole("tabpanel", { name })).toBeVisible();
    }
    const sideways = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(sideways).toBeLessThanOrEqual(0);
  });
});
