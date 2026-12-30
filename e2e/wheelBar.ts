import type { Page } from "@playwright/test";

/** Chooses the circle of the book, or one wheel for each chapter. */
export async function chooseLayout(page: Page, name: string): Promise<void> {
  await page.getByRole("combobox", { name: "Layout", exact: true }).selectOption({ label: name });
}

/** Chooses the scenes alone, or the threads of the tags too. */
export async function chooseShown(page: Page, name: "Story" | "Threads"): Promise<void> {
  await page.getByRole("combobox", { name: "Show", exact: true }).selectOption({ label: name });
}
