import { expect, test, type Page } from "@playwright/test";
import { openBlank } from "../open.ts";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const title = (page: Page) => page.getByRole("textbox", { name: "Title of the story" });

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
  await expect(title(page)).toHaveValue("");
  await expect(title(page)).toHaveAttribute("placeholder", "Untitled plot");
  await expect(page).toHaveTitle("Plotty");
  await title(page).fill("The Ball");
  await expect(page).toHaveTitle("The Ball — Plotty");
  await tab(page, "Trial notes").click();
  await expect(page.getByRole("tabpanel")).toContainText("“The Ball” has 0 scenes.");
  await title(page).fill("  ");
  await expect(page).toHaveTitle("Plotty");
});

test("the story stays as it is while the views change", async ({ page }) => {
  await title(page).fill("The Ball");
  await page.getByRole("button", { name: "Add a scene" }).click();
  await page.getByRole("button", { name: "Add a scene" }).click();
  await tab(page, "Trial notes").click();
  await expect(page.getByRole("tabpanel", { name: "Trial notes" })).toContainText(
    "“The Ball” has 2 scenes.",
  );
  await tab(page, "Trial scenes").click();
  await expect(page.getByRole("tabpanel")).toContainText("Scenes: 2");
  await expect(title(page)).toHaveValue("The Ball");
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
  ]) {
    await page.keyboard.press(key);
    await expect(tab(page, name)).toBeFocused();
    await expect(page.getByRole("tabpanel", { name })).toBeVisible();
  }
  for (const control of [
    page.getByRole("button", { name: "Undo" }),
    page.getByRole("button", { name: "Redo" }),
    page.getByRole("button", { name: "Clear filters" }),
    page.getByRole("button", { name: "Colours" }),
    page.getByRole("button", { name: "Load story" }),
    page.getByRole("button", { name: "Save story" }),
    page.getByRole("button", { name: "New story" }),
    page.getByRole("button", { name: "System settings" }),
    title(page),
  ]) {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
  }
  // In the field, the same keys belong to the text.
  await page.keyboard.type("Bal");
  await page.keyboard.press("Home");
  await page.keyboard.type("The ");
  await expect(title(page)).toHaveValue("The Bal");
  await expect(tab(page, "Trial notes")).toHaveAttribute("aria-selected", "true");
});

test("a view that fails says so, and the rest of the page still works", async ({ page }) => {
  await title(page).fill("The Ball");
  await tab(page, "Trial broken").click();
  await expect(page.getByRole("alert")).toContainText("Trial broken can’t be shown");
  await expect(title(page)).toHaveValue("The Ball");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toBeVisible();

  await tab(page, "Trial scenes").click();
  await page.getByRole("button", { name: "Add a scene" }).click();
  await tab(page, "Trial broken").click();
  await expect(page.getByRole("tabpanel")).toHaveText("Repaired");
});

test("a story that comes back to a view that fails still opens", async ({ page }) => {
  await title(page).fill("The Ball");
  await tab(page, "Trial broken").click();
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("Trial broken can’t be shown");
  await expect(title(page)).toHaveValue("The Ball");
  await tab(page, "Trial scenes").click();
  await expect(page.getByRole("tabpanel")).toContainText("Scenes: 0");
});

test("the tabs stay at the top while the page scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 200 });
  await page.addStyleTag({ content: "main { height: 2000px }" });
  await page.mouse.move(400, 150);
  await page.mouse.wheel(0, 1000);
  await expect(title(page)).not.toBeInViewport();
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
