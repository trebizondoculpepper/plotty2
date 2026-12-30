import type { Page } from "@playwright/test";

/** Chooses the circle of the book, or one wheel for each chapter. */
export async function chooseLayout(page: Page, name: string): Promise<void> {
  await page.getByRole("combobox", { name: "Layout", exact: true }).selectOption({ label: name });
}
