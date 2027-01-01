import { expect, type Locator, type Page } from "@playwright/test";
import { inspectorNamed } from "./inspector.ts";

/** The button with the type of the tag or idea that is open. Its name begins with the type. */
export const typeOf = (scope: Page | Locator) => scope.getByRole("button", { name: / Type$/ });

export async function chooseType(
  page: Page,
  name: string,
  scope: Page | Locator = page,
): Promise<void> {
  await typeOf(scope).click();
  await page.getByRole("option", { name, exact: true }).click();
}

/** Opens a tag from the library, where a click only picks it out. */
export async function openTag(page: Page, name: string): Promise<void> {
  await page.locator("button[data-tag]", { hasText: name }).dblclick();
  await expect(inspectorNamed(page, /^Tag Inspector/)).toBeFocused();
}

/** Beside the box for a new idea. */
export async function chooseNextType(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: / Type of the next idea$/ }).click();
  await page.getByRole("option", { name, exact: true }).click();
}
