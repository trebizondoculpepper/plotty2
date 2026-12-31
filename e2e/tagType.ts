import { expect, type Locator, type Page } from "@playwright/test";
import { inspectorNamed } from "./inspector.ts";

/** The button with the type of the tag that is open. Its name begins with the type. */
export const typeOf = (scope: Page | Locator) => scope.getByRole("button", { name: / Type$/ });

export async function chooseType(page: Page, name: string): Promise<void> {
  await typeOf(page).click();
  await page.getByRole("option", { name, exact: true }).click();
}

/** Opens a tag from the library, where a click only picks it out. */
export async function openTag(page: Page, name: string): Promise<void> {
  await page.locator("button[data-tag]", { hasText: name }).dblclick();
  await expect(inspectorNamed(page, /^Tag Inspector/)).toBeFocused();
}
