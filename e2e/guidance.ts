import type { Page } from "@playwright/test";

/** Where a guide to the structure is chosen, on the page Story. */
export const guidance = (page: Page) =>
  page.getByRole("combobox", { name: "Story structure guidance", exact: true });

/** The way there from the hub, while there is no guide. */
export const guidanceLink = (page: Page) =>
  page.getByRole("link", { name: "Choose story guidance", exact: true });

/** The title in the hub, while there is no guide. */
export const hub = (page: Page) => page.getByRole("img", { name: /^The hub/ });

/** The broader concepts round the stages, which only some guides have. */
export const concepts = (page: Page) => page.getByRole("toolbar", { name: /^Concepts of/ });

/** The stages of the guide in the hub, which are buttons. */
export const stages = (page: Page) => page.getByRole("toolbar", { name: /^Stages of/ });
