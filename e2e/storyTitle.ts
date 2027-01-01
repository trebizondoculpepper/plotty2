import { expect, type Page } from "@playwright/test";

const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name, exact: true });

/** The field on the page of the story. */
export const titleField = (page: Page) =>
  page.getByRole("textbox", { name: "Title of the story", exact: true });

/** The name of the open view. Not what shows, since some skins write it in capitals. */
const openView = async (page: Page) =>
  (await page
    .getByRole("tablist", { name: "Views" })
    .getByRole("tab", { selected: true })
    .textContent()) ?? "";

/** Gives the story another title, and goes back to the view that was open. */
export async function rename(page: Page, title: string): Promise<void> {
  const before = await openView(page);
  await view(page, "Setup").click();
  await titleField(page).fill(title);
  await view(page, before).click();
}

/** What a bookmark of Plotty is called, and the page with a story that has no title. */
export const PLOTTY = "Plotty — A visual story planner for writers";

/** Looks at the title at the top of the page, and on the browser’s tab. */
export async function expectTitle(page: Page, title: string): Promise<void> {
  const shown = title === "" ? "Unnamed story" : title;
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(shown);
  await expect(page).toHaveTitle(title === "" ? PLOTTY : `Plotty: ${title}`);
}

/** Looks in Setup whether the story is as in the last file, and goes back to the open view. */
export async function expectInFile(page: Page, isInFile: boolean): Promise<void> {
  const before = await openView(page);
  await view(page, "Setup").click();
  await expect(page.getByRole("region", { name: "Story file", exact: true })).toContainText(
    isInFile ? /✓ (As in its last file|.* No changes since)/ : /● /,
  );
  await view(page, before).click();
}
