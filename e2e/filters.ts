import type { Locator, Page } from "@playwright/test";

/** The button that opens the filters above a list. */
export const filters = (within: Page | Locator) =>
  within.getByRole("button", { name: /^Filters( \(\d\))?$/ });

/** What takes a filter off, such as "Type: Character". */
export const chip = (page: Page, words: string) =>
  page.getByRole("button", { name: `Remove filter ${words}`, exact: true });

/** One of the choices, while the filters are open: "Character, 2 tags". */
export const choice = (page: Page, group: "Type" | "Colour", name: string | RegExp) =>
  page.getByRole("group", { name: group, exact: true }).getByRole("radio", { name });

/** Opens the filters, chooses one, and closes them. */
export async function filterBy(
  page: Page,
  group: "Type" | "Colour",
  name: string | RegExp,
): Promise<void> {
  await filters(page).click();
  await choice(page, group, name).check();
  await page.keyboard.press("Escape");
}
