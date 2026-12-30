import type { Locator, Page } from "@playwright/test";

/** The button with the type of the tag that is open. Its name begins with the type. */
export const typeOf = (scope: Page | Locator) => scope.getByRole("button", { name: / Type$/ });

export async function chooseType(page: Page, name: string): Promise<void> {
  await typeOf(page).click();
  await page.getByRole("option", { name, exact: true }).click();
}
