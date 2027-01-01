import { expect, type Locator, type Page } from "@playwright/test";

/** The colours beside the button that opened them, such as "Colour of Ash". */
export const picker = (page: Page, name: string): Locator =>
  page.getByRole("dialog", { name, exact: true });

/** Chooses a colour in the picker that is open, which closes it. */
export async function pick(page: Page, name: string, color: string): Promise<void> {
  await picker(page, name).getByRole("button", { name: color, exact: true }).click();
  await expect(picker(page, name)).toHaveCount(0);
}
