import type { Page } from "@playwright/test";

/** The field that searches the whole story. */
export const search = (page: Page) => page.getByRole("combobox", { name: "Search", exact: true });

/** What can be done around the field while it is open. */
export const searching = (page: Page) => page.getByRole("search", { name: "The whole story" });

export const results = (page: Page) =>
  searching(page).getByRole("listbox", { name: "Results" }).getByRole("option");

/** Keeps to one kind, whatever number stands behind its name. */
export const searchIn = (page: Page, kind: string) =>
  searching(page).getByRole("button", { name: new RegExp(`^${kind}( [\\d,]+)?$`) });

/** Opens the window with all notes, by way of the search. */
export async function openAllNotes(page: Page): Promise<void> {
  await search(page).click();
  await searchIn(page, "Notes").click();
  await results(page).filter({ hasText: "Filter and sort notes" }).click();
}
