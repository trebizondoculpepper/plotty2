import { expect, type Locator, type Page } from "@playwright/test";

/** The button that opens the filters above a list. */
export const filters = (within: Page | Locator) =>
  within.getByRole("button", { name: /^Filters( \(\d\))?$/ });

/** What takes a filter off, such as "Type: Character". */
export const chip = (page: Page, words: string) =>
  page.getByRole("button", { name: `Remove filter ${words}`, exact: true });

/** One of the choices, while the filters are open: "Character, 2 tags". */
export const choice = (page: Page, group: "Type" | "Colour", name: string | RegExp) =>
  page.getByRole("group", { name: group, exact: true }).getByRole("radio", { name });

/** Shows these chapters and no others, in a view that has them among its filters. Without any, all of them. */
export async function filterChapters(
  page: Page,
  many: "Chapters" | "Acts",
  ...names: readonly string[]
): Promise<void> {
  await filters(page).press("Enter");
  const list = page.getByRole("group", { name: many, exact: true });
  await list.getByRole("checkbox", { name: `All ${many.toLowerCase()}`, exact: true }).check();
  for (const name of names) {
    // One after the other, as an author does it.
    // oxlint-disable-next-line no-await-in-loop
    await list.getByRole("checkbox", { name, exact: true }).check();
  }
  await page.keyboard.press("Escape");
  await expect(filters(page)).toBeFocused();
}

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
