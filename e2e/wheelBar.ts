import { expect, type Page } from "@playwright/test";
import { button } from "./byName.ts";

/** The gear in the bar above the wheel. */
export const gear = (page: Page) => button(page, "Wheel settings");

/** What the gear opens. */
export const options = (page: Page) =>
  page.getByRole("dialog", { name: "Wheel settings", exact: true });

/** Chooses the circle of the book, or one wheel for each chapter. */
export const chooseLayout = (page: Page, name: string) => chooseOption(page, "Layout", name);

/** Chooses what the widths of the scenes stand for. */
export const chooseSize = (page: Page, name: string) => chooseOption(page, "Scene size", name);

/** Chooses in one of the lists behind the gear. */
export async function chooseOption(page: Page, list: string, name: string): Promise<void> {
  await gear(page).click();
  await options(page)
    .getByRole("combobox", { name: list, exact: true })
    .selectOption({ label: name });
  await page.keyboard.press("Escape");
  await expect(options(page)).toHaveCount(0);
}
