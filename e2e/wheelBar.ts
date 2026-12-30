import { expect, type Page } from "@playwright/test";
import { button } from "./byName.ts";

/** The gear in the bar above the wheel. */
export const gear = (page: Page) => button(page, "View options");

/** What the gear opens. */
export const options = (page: Page) => page.getByRole("dialog", { name: "View options" });

/** Chooses the circle of the book, or one wheel for each chapter. */
export async function chooseLayout(page: Page, name: string): Promise<void> {
  await gear(page).click();
  await options(page)
    .getByRole("combobox", { name: "Layout", exact: true })
    .selectOption({ label: name });
  await page.keyboard.press("Escape");
  await expect(options(page)).toHaveCount(0);
}
