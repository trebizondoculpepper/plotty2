import type { Locator } from "@playwright/test";

/** Chooses in the window of "Move to…" where the scenes go, by the whole name of the chapter. */
export async function chooseDestination(dialog: Locator, name: string): Promise<void> {
  await dialog.getByRole("option", { name, exact: true }).click();
}
