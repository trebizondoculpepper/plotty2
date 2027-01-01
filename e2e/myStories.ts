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
