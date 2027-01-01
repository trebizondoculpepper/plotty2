import { expect, type Page } from "@playwright/test";
import { chooseInMenu } from "./open.ts";

export const myStories = (page: Page) => page.getByRole("dialog", { name: "My Stories" });

export const books = (page: Page) =>
  myStories(page).getByRole("list", { name: "Stories" }).getByRole("listitem");

/** The button that opens a story, by its title. It says when the story changed after that. */
export const cover = (page: Page, title: string) =>
  myStories(page).getByRole("button", { name: new RegExp(`^${title}, changed `) });

export const titlesOnShelf = (page: Page) => books(page).locator("button[data-cover]");

export async function showMyStories(page: Page): Promise<void> {
  await chooseInMenu(page, "Open story");
  await expect(myStories(page)).toBeVisible();
}

/** Opens another story in this browser. */
export async function openFromShelf(page: Page, title: string): Promise<void> {
  await showMyStories(page);
  await cover(page, title).first().press("Enter");
}

export const trash = (page: Page) => page.getByRole("dialog", { name: "Trash", exact: true });

/** Moves a story there, in My Stories. */
export async function moveToTrash(page: Page, title: string): Promise<void> {
  const about = (what: string) =>
    myStories(page)
      .getByRole("button", { name: new RegExp(`^${what} ${title}, `) })
      .first();
  await about("More for").click();
  await about("Move to Trash:").click();
}

/** Deletes the story that is open, and leaves a blank one. */
export async function deleteForGood(page: Page, title: string): Promise<void> {
  await showMyStories(page);
  await moveToTrash(page, title);
  await myStories(page).getByRole("button", { name: "Trash (1)" }).click();
  await trash(page).getByRole("button", { name: "Empty Trash" }).click();
  await page.getByRole("button", { name: "Delete 1 story for good" }).click();
  await expect(trash(page)).toContainText("Deleted 1 story for good.");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "New story" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}
