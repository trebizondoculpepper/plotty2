import { expect, type Page } from "@playwright/test";
import { button } from "./byName.ts";

/** The gear in the bar above the text. */
export const textGear = (page: Page) => button(page, "View options");

/** What the gear opens. */
export const textOptions = (page: Page) =>
  page.getByRole("dialog", { name: "Text settings", exact: true });

/** Turns one of the switches behind the gear round. */
export async function chooseInText(page: Page, name: string): Promise<void> {
  await textGear(page).click();
  await textOptions(page).getByRole("switch", { name, exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(textOptions(page)).toHaveCount(0);
}
