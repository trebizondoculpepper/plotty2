import type { TagTypeId } from "../src/model/tagTypes.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Story, Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const editor = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });
const text = (page: Page, name: "Précis" | "Main text" = "Précis") =>
  editor(page).getByRole("textbox", { name, exact: true });
const list = (page: Page) => page.getByRole("listbox", { name: "Suggested tags" });
const option = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const names = (page: Page) => editor(page).locator("[data-tag-name]");
const choices = (page: Page, words: string) =>
  page.getByRole("group", { name: `Tag this scene for “${words}”` });
const tagged = (page: Page) =>
  editor(page).getByRole("region", { name: "Tags of this scene" }).getByRole("listitem");
const link = (page: Page, tag: string) =>
  editor(page)
    .getByRole("region", { name: "Tags of this scene" })
    .getByRole("listitem", { name: tag, exact: true });
const said = (page: Page) => editor(page).getByRole("status");

/** The scene Ash has the slippers, which are in view but play no part yet. */
function story(): Story {
  const base = example();
  const tag = (id: string, type: TagTypeId, name: string, ...otherNames: string[]): Tag => ({
    ...{ id, type, name, otherNames, color: "#d6e4f7", icon: "", description: "", notes: "" },
  });
  return {
    ...base,
    tags: [
      tag("tella", "character", "Cinderella", "Ella"),
      tag("tprince", "character", "The prince"),
      tag("tann", "character", "Ann", "the keeper"),
      tag("tanna", "character", "Annabel", "The keeper"),
      tag("tshoe", "thing", "Magic Slippers", "Slippers", "Shoes"),
      tag("thall", "unknown", "Great Hall"),
      tag("trose", "thing", "Rose"),
      tag("tbriar", "character", "Briar", "Rose"),
    ],
    scenes: base.scenes.map((scene) =>
      scene.id === "sash"
        ? { ...scene, precis: "", tags: [{ tag: "tshoe", intensity: 0, role: "on the shelf" }] }
        : { ...scene, tags: [] },
    ),
  };
}

async function openAsh(page: Page, from = story()) {
  await openScenes(page, from);
  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  await text(page).click();
}

/** Long enough for the next change to be a step of its own for Undo. */
const pause = (page: Page) => page.clock.runFor(1000);

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1400, height: 1000 });
});

test("the keys accept a name that is begun, which tags the scene", async ({ page }) => {
  await openAsh(page);
  await page.keyboard.type("Then Cin");
  await expect(option(page, "Cinderella, Character")).toHaveAttribute("aria-selected", "false");
  await expect(tagged(page)).toHaveCount(1);
  await expectAccessible(page);
  await page.keyboard.press("ArrowDown");
  await expect(option(page, "Cinderella, Character")).toHaveAttribute("aria-selected", "true");
  const active = await text(page).getAttribute("aria-activedescendant");
  await expect(option(page, "Cinderella, Character")).toHaveAttribute("id", active ?? "none");
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(text(page)).toHaveText("Then Cinderella");
  await expect(text(page)).toBeFocused();
  await expect(list(page)).toHaveCount(0);
  await expect(link(page, "Cinderella").getByRole("textbox", { name: "Intensity" })).toHaveValue(
    "1",
  );
  await expect(said(page).filter({ hasText: "Tagged: Cinderella" })).toHaveCount(1);
  await pause(page);
  await chooseInMenu(page, "Undo");
  await expect(tagged(page)).toHaveCount(1);
  await expect(text(page)).not.toContainText("Cinderella");
});

test("Return makes a paragraph while nothing is chosen, and Escape closes only the list", async ({
  page,
}) => {
  await openAsh(page);
  await page.keyboard.type("Cin");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  await expect(text(page)).toBeFocused();
  await page.keyboard.type("d");
  await expect(list(page)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(text(page).locator("p")).toHaveCount(2);
  await expect(list(page)).toHaveCount(0);
  await expect(tagged(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(editor(page)).toHaveCount(0);
});

test("whole names tag the scene once, with links that are there left alone", async ({ page }) => {
  await openAsh(page);
  await page.keyboard.type(
    "In the great hall the prince gives cinderella her magic slippers. The slippers are shoes, Ella!",
  );
  await expect(names(page)).toHaveText([
    ...["great hall", "the prince", "cinderella", "magic slippers", "slippers", "shoes", "Ella"],
  ]);
  await expect(tagged(page)).toHaveCount(4);
  for (const name of ["Magic Slippers", "Great Hall", "The prince", "Cinderella"]) {
    await expect(link(page, name)).toHaveCount(1);
  }
  const shoes = link(page, "Magic Slippers");
  await expect(shoes.getByRole("textbox", { name: "Intensity" })).toHaveValue("0");
  await expect(shoes.getByRole("combobox", { name: "Role in this scene" })).toHaveValue(
    "on the shelf",
  );
  await expectAccessible(page);

  // The words can go. The tags stay until the author takes them off.
  await text(page).press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await expect(text(page)).toHaveText("");
  await expect(tagged(page)).toHaveCount(4);
  await button(page, "Untag Cinderella").click();
  await expect(tagged(page)).toHaveCount(3);
  await text(page).click();
  await page.keyboard.type("Ella sleeps");
  await expect(tagged(page)).toHaveCount(4);
});

test("a name can go on, so it only tags when the author has finished it", async ({ page }) => {
  await openAsh(page);
  await page.keyboard.type("Ann");
  await expect(names(page)).toHaveText("Ann");
  await expect(tagged(page)).toHaveCount(1);
  await page.keyboard.type("abel ");
  await expect(link(page, "Annabel")).toBeVisible();
  await expect(link(page, "Ann")).toHaveCount(0);
  await page.keyboard.type("and Ann");
  // Leaving the text finishes it too.
  await editor(page).getByRole("textbox", { name: "Title" }).click();
  await expect(link(page, "Ann")).toBeVisible();
  await pause(page);
  await chooseInMenu(page, "Undo");
  await expect(link(page, "Ann")).toHaveCount(0);
});

test("closing the window finishes a name as well", async ({ page }) => {
  await openAsh(page);
  await page.keyboard.type("Ella");
  await page.keyboard.press("Escape");
  await expect(editor(page)).toHaveCount(0);
  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  await expect(link(page, "Cinderella")).toBeVisible();
});

test("a name of two tags waits for a choice, with the keys and from the tools", async ({
  page,
}) => {
  await openAsh(page);
  await page.keyboard.type("A rose, and the keeper.");
  await expect(names(page)).toHaveText(["rose", "the keeper"]);
  await expect(tagged(page)).toHaveCount(1);
  await expect(said(page).filter({ hasText: "“the keeper” can be 2 tags" })).toHaveCount(1);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Alt+Enter");
  const keeper = choices(page, "the keeper");
  await expect(keeper.getByRole("button", { name: "Ann, Character" })).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(keeper).toHaveCount(0);
  await expect(text(page)).toBeFocused();
  await expect(tagged(page)).toHaveCount(1);
  await page.keyboard.press("Alt+Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(keeper.getByRole("button", { name: "Annabel, Character" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(link(page, "Annabel")).toBeVisible();
  await expect(link(page, "Ann")).toHaveCount(0);
  await page.keyboard.press("Escape");
  // Before the focus is back in the text, it would be taken from the button again.
  await expect(text(page)).toBeFocused();

  await button(page, "Names (2, 1 to choose)").focus();
  await page.keyboard.press("Enter");
  const all = page.getByRole("group", { name: "Names in Précis" });
  await expect(all.getByRole("group")).toHaveCount(2);
  await all.getByRole("button", { name: "Briar, Character" }).focus();
  await page.keyboard.press("Enter");
  await expect(link(page, "Briar")).toBeVisible();
  await expect(button(page, "Names (2)")).toBeVisible();
  await expectAccessible(page);
  await all.getByRole("button", { name: "Briar, Character" }).press("Enter");
  await expect(link(page, "Briar")).toHaveCount(0);
});

test("a click on a name shows its tag, and writing goes on", async ({ page }) => {
  await openAsh(page);
  await editor(page)
    .getByRole("button", { name: /Main text/ })
    .click();
  await text(page, "Main text").click();
  await page.keyboard.type("Rose wakes. ");
  await names(page).click();
  const rose = choices(page, "Rose");
  await expect(rose).toBeVisible();
  const [word, box] = [await names(page).boundingBox(), await rose.boundingBox()];
  expect(box?.y).toBeGreaterThanOrEqual((word?.y ?? 0) + (word?.height ?? 0));
  await expect(text(page, "Main text")).toBeFocused();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
  await expect(rose).toHaveCount(0);
  await names(page).click();
  await rose.getByRole("button", { name: "Rose, Thing" }).click();
  await expect(link(page, "Rose")).toBeVisible();
  await editor(page).getByRole("textbox", { name: "Title" }).click();
  await expect(rose).toHaveCount(0);
});

test("a card in Detail finds names as well", async ({ page }) => {
  await openScenes(page, story());
  await button(page, "Detail").click();
  await button(page, "Edit the précis of Ash").click();
  await page.keyboard.type("Cinderella ");
  await expect(
    page.getByRole("region", { name: "Tags of Ash" }).getByRole("listitem", { name: "Cinderella" }),
  ).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a finger takes a suggestion and makes a choice at 320 pixels", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openAsh(page);
    await page.keyboard.type("Slip");
    await option(page, "Slippers, Magic Slippers, Thing").tap();
    await expect(text(page)).toHaveText("Slippers");
    await expect(tagged(page)).toHaveCount(1);
    await page.keyboard.type(" and rose.");
    await names(page).last().tap();
    await choices(page, "rose").getByRole("button", { name: "Briar, Character" }).tap();
    await expect(link(page, "Briar")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
  });
});

test("the names of the Utility tags are ordinary words, and stamp nothing", async ({ page }) => {
  const utility = ["Question", "Fix", "Keep", "Star", "Rewrite", "Text"].map((name, i): Tag => ({
    ...{ id: `u${i}`, type: "utility", name, otherNames: [] },
    ...{ color: null, icon: "", description: "", notes: "" },
  }));
  const base = story();
  await openAsh(page, { ...base, tags: [...base.tags, ...utility] });
  await page.keyboard.type("sta");
  await expect(list(page)).toHaveCount(0);
  await page.keyboard.type("r. Keep the text? Fix and rewrite the question. Cinderella. ");
  await expect(tagged(page)).toHaveCount(2);
  await expect(link(page, "Cinderella")).toBeVisible();
  await expect(names(page)).toHaveText(["Cinderella"]);
});
