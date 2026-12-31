import { expect, type Locator, type Page } from "@playwright/test";

// For tests that go by roles, names and keys, as a screen reader or an app for speech does it.

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Waits until a screen reader is told something, by any status or alert on the page. */
export async function expectSaid(page: Page, words: string | RegExp): Promise<void> {
  const message = page.locator("output, [role=status], [role=alert]").filter({ hasText: words });
  await expect(message.first()).toBeAttached();
}

/** A message near the bottom of the page, by some of its words. */
export const message = (page: Page, words: string | RegExp): Locator =>
  page.getByRole("region", { name: "Messages" }).locator("[data-kind]").filter({ hasText: words });

/** Presses Tab until something has the focus, as someone without a mouse gets there. */
export async function tabTo(page: Page, target: Locator, most = 60): Promise<void> {
  for (let i = 0; i < most; i++) {
    // Each step needs the one before it.
    // oxlint-disable-next-line no-await-in-loop
    if (await target.evaluate((element) => element === document.activeElement)) return;
    // oxlint-disable-next-line no-await-in-loop
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}
