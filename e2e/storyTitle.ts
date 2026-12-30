import { expect, type Page } from "@playwright/test";

const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name, exact: true });

/** The field on the page of the story. */
export const titleField = (page: Page) =>
  page.getByRole("textbox", { name: "Title of the story", exact: true });

/** The row above every view, with the title and the state of saving. */
export const storyRow = (page: Page) =>
  page.getByRole("region", { name: "This story", exact: true });

/** Gives the story another title, and goes back to the view that was open. */
export async function rename(page: Page, title: string): Promise<void> {
  const selected = page.getByRole("tab", { selected: true });
  const before = await selected.innerText();
  await view(page, "Story").click();
  await titleField(page).fill(title);
  await view(page, before).click();
}

/** Looks at the title above the view. */
export async function expectTitle(page: Page, title: string): Promise<void> {
  await expect(storyRow(page).locator("> strong")).toHaveText(
    title === "" ? "Untitled plot" : title,
  );
}
