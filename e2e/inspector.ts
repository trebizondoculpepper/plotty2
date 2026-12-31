import type { Locator, Page } from "@playwright/test";

/** An Inspector that shows. One that shares its dock with others is the panel of a tab. */
export const inspectorNamed = (page: Page, name: string | RegExp): Locator =>
  page.getByRole("region", { name }).or(page.getByRole("tabpanel", { name }));

/** The tab of an Inspector that shares its dock with others. */
export const inspectorTab = (page: Page, side: "left" | "right", name: string): Locator =>
  page.getByRole("tablist", { name: `Inspectors on the ${side}` }).getByRole("tab", {
    name,
    exact: true,
  });
