import { expect, type Page } from "@playwright/test";
import { button } from "./byName.ts";

/** The gear in the bar above the text. */
export const textGear = (page: Page) => button(page, "View options");

/** What the gear opens. */
export const textOptions = (page: Page) =>
  page.getByRole("dialog", { name: "Text settings", exact: true });

/** Turns one of the switches behind the gear round. */
export async function chooseInText(page: Page, name: string): Promise<void> {
  // With a click it would have to be in sight, and the bar goes after scrolling down.
  await textGear(page).press("Enter");
  await textOptions(page).getByRole("switch", { name, exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(textOptions(page)).toHaveCount(0);
}

/** The choice where the notes are, in what the gear opens. */
export const notesPosition = (page: Page) =>
  textOptions(page).getByRole("combobox", { name: "Position of margin notes", exact: true });

/** Puts all notes somewhere, such as "Floating" or "In margin", with the keys or a finger. */
export async function placeNotes(page: Page, where: string, how?: "tap"): Promise<void> {
  // The bar is out of sight after scrolling down, where only the keys reach it.
  await (how ? textGear(page).tap() : textGear(page).press("Enter"));
  await notesPosition(page).selectOption(where);
  const close = textOptions(page).getByRole("button", { name: /^Close/ });
  await (how ? close.tap() : page.keyboard.press("Escape"));
  await expect(textOptions(page)).toHaveCount(0);
  await expect(textGear(page)).toBeFocused();
}
