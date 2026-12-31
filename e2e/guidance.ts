import { expect, type Page } from "@playwright/test";
import { gear, options } from "./wheelBar.ts";

/** Where a guide to the structure is chosen, in the settings of the Wheel. */
export const guidance = (page: Page) =>
  page.getByRole("combobox", { name: "Story structure guidance", exact: true });

/** Goes to the Wheel and opens its settings, where the guide is chosen. */
export async function openGuidance(page: Page): Promise<void> {
  await page.getByRole("tab", { name: "Wheel", exact: true }).click();
  await gear(page).click();
  await expect(guidance(page)).toBeVisible();
}

/** Closes the settings of the Wheel, which shows the guide then. */
export async function closeGuidance(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(options(page)).toHaveCount(0);
}

/** Chooses a guide, or "Off", by its name or its id. */
export async function chooseGuidance(page: Page, guide: string): Promise<void> {
  await openGuidance(page);
  await guidance(page).selectOption(guide);
  await closeGuidance(page);
}

/** The way there from the hub, while there is no guide. */
export const guidanceLink = (page: Page) =>
  page.getByRole("link", { name: "Choose story guidance", exact: true });

/** The title in the hub, while there is no guide. */
export const hub = (page: Page) => page.getByRole("img", { name: /^The hub/ });

/** The broader concepts round the stages, which only some guides have. */
export const concepts = (page: Page) => page.getByRole("toolbar", { name: /^Concepts of/ });

/** The stages of the guide in the hub, which are buttons. */
export const stages = (page: Page) => page.getByRole("toolbar", { name: /^Stages of/ });
