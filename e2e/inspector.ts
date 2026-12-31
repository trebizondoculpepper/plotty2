import { expect, type Locator, type Page } from "@playwright/test";

/** An Inspector that shows. One that shares its dock with others is the panel of a tab. */
export const inspectorNamed = (page: Page, name: string | RegExp): Locator =>
  page.getByRole("region", { name }).or(page.getByRole("tabpanel", { name }));

/** The tab of an Inspector that shares its dock with others. */
export const inspectorTab = (page: Page, side: "left" | "right", name: string): Locator =>
  page.getByRole("tablist", { name: `Inspectors on the ${side}` }).getByRole("tab", {
    name,
    exact: true,
  });

/** Selects the card of an idea with the keys, and opens its Inspector. */
export async function inspectIdea(page: Page, card: Locator): Promise<Locator> {
  await card.press("Enter");
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await card.press("Enter");
  const inspector = inspectorNamed(page, /^Idea Inspector/).last();
  await expect(inspector.getByRole("textbox", { name: "Words" })).toBeFocused();
  return inspector;
}

/** Presses the pin of an Inspector, so that it shows in every view. */
export async function keepAcross(inspector: Locator): Promise<void> {
  const pin = inspector.getByRole("button", { name: /^Keep across tabs/ });
  await pin.press("Enter");
  await expect(pin).toHaveAttribute("aria-pressed", "true");
}
