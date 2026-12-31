import { openTag } from "./tagType.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story, Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { inspectIdea } from "./inspector.ts";
import { button, expectSaid } from "./byName.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const card = (page: Page, name: string) =>
  page.getByRole("region", { name: "Board" }).getByRole("button", { name, exact: true });
const cards = (page: Page) => page.locator(".react-flow__node");
const lines = (page: Page) => page.locator(".react-flow__edge");
const dashed = (page: Page) => page.locator('.react-flow__edge [data-hidden="true"]');
const show = (page: Page) => page.getByRole("combobox", { name: "Show", exact: true });
const inStory = (page: Page) => page.getByRole("region", { name: "In the story" });

/** Fog, Rain, Mist and Wind, where Rain is linked to each of the others, and only it has a tag. */
function linked(): Story {
  const idea = (id: string, text: string, x: number, y: number, tags: string[] = []): Idea => ({
    ...{ id, text, type: "event", x, y, where: "board", reason: "", color: null },
    ...{ drawing: "", tags, became: [], belongsTo: [], passages: [] },
  });
  const tag = (id: string, name: string): Tag => ({
    ...{ id, name, type: "theme", icon: null, color: null, description: "" },
    ...{ otherNames: [], notes: "" },
  });
  return {
    ...example(),
    tags: [tag("tlove", "Love"), tag("tloss", "Loss")],
    ideas: [
      idea("ifog", "Fog", 14, 14),
      idea("irain", "Rain", 200, 120, ["tlove"]),
      idea("imist", "Mist", 400, 14),
      idea("iwind", "Wind", 400, 260),
    ],
    links: [
      { between: ["ifog", "irain"], label: "brings" },
      { between: ["irain", "imist"], label: "" },
      { between: ["iwind", "irain"], label: "" },
    ],
  };
}

async function open(page: Page) {
  await page.clock.install();
  await openScenes(page, linked());
  await page.getByRole("tab", { name: "Ideas" }).press("Enter");
  await expect(cards(page)).toHaveCount(4);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
});

test("hiding used ideas joins those around them with dashed lines, until all show again", async ({
  page,
}) => {
  await open(page);
  const before = await card(page, "Mist, Event").boundingBox();
  await expect(show(page).getByRole("option")).toHaveText(["All (4)", "Used (1)", "Unused (3)"]);
  await show(page).selectOption("unused");
  await expectSaid(page, "3 of 4 ideas shown.");
  await expect(cards(page)).toHaveCount(3);
  await expect(lines(page)).toHaveCount(3);
  await expect(dashed(page)).toHaveCount(3);
  await expect(card(page, "Fog, Event")).toHaveAccessibleDescription(
    /^Not linked\. Through hidden ideas: Mist, via 1 hidden idea; Wind, via 1 hidden idea\. Enter/,
  );
  expect(await card(page, "Mist, Event").boundingBox()).toEqual(before);
  await expectAccessible(page);
  await inspectIdea(page, card(page, "Fog, Event"));
  const selected = page.getByRole("region", { name: "Selected ideas" });
  await expect(selected).toContainText("Linked to hidden ideas: Rain.");
  await expect(selected).toContainText("Through hidden ideas: Mist, via 1 hidden idea; Wind");
  const links = page.getByRole("region", { name: "Links" });
  await expect(links).toContainText("Event. Tag: Love, Theme.");

  // Going to a hidden idea shows it, and with it all others.
  await links.getByRole("button", { name: "Go to Rain" }).press("Enter");
  await expect(card(page, "Rain, Event")).toBeFocused();
  await expect(show(page)).toHaveValue("all");
  await expect(dashed(page)).toHaveCount(0);
  await expect(lines(page)).toHaveCount(3);

  // Nothing of it is saved.
  await show(page).selectOption("used");
  await expect(cards(page)).toHaveCount(1);
  await page.clock.runFor(2000);
  await page.reload();
  await page.getByRole("tab", { name: "Ideas" }).press("Enter");
  await expect(cards(page)).toHaveCount(4);
  await expect(lines(page)).toHaveCount(3);
  await expect(dashed(page)).toHaveCount(0);
});

test("the keys tag an idea and take the tag away again, and the scenes stay as they are", async ({
  page,
}) => {
  await open(page);
  await inspectIdea(page, card(page, "Fog, Event"));
  const tag = inStory(page).getByRole("combobox", { name: "Tag" });
  await expect(tag.getByRole("option")).toHaveText(["Choose a tag…", /Loss$/, /Love$/]);
  await tag.selectOption("tlove");
  await tag.press("Tab");
  await page.keyboard.press("Enter");
  await expectSaid(page, "Fog has the tag Love.");
  await expect(show(page).getByRole("option", { name: "Used (2)", exact: true })).toHaveCount(1);
  await tag.selectOption("tloss");
  await button(page, "Add tag").press("Enter");
  await expect(inStory(page).getByRole("listitem")).toHaveText([/^Tag: Love/, /^Tag: Loss/]);
  await expectAccessible(page);

  await page.clock.runFor(2000);
  await page.reload();
  await page.getByRole("tab", { name: "Ideas" }).press("Enter");
  await inspectIdea(page, card(page, "Fog, Event"));
  await button(page, "Remove the tag Love").press("Enter");
  await expectSaid(page, "Fog is no longer linked to the tag Love.");
  await expect(button(page, "Tag: Loss")).toBeFocused();
  await expect(show(page).getByRole("option", { name: "Used (2)", exact: true })).toHaveCount(1);

  // Without the last one it is unused, so the filter hides it.
  await show(page).selectOption("used");
  await button(page, "Remove the tag Loss").press("Enter");
  await expectSaid(page, "Fog is no longer linked to the tag Loss.");
  await expectSaid(page, "The filter hides it now.");
  await expect(card(page, "Fog, Event")).toHaveCount(0);
  // Its Inspector stays, and the focus in it.
  await expect(inStory(page).getByRole("combobox", { name: "Tag" })).toBeFocused();
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(card(page, "Fog, Event")).toBeVisible();

  // The tag is still there, says where it is, and no scene has it.
  await page.getByRole("tab", { name: "Tags" }).press("Enter");
  await openTag(page, "Loss");
  await expect(page.getByRole("region", { name: "On ideas" })).toContainText("Fog");
  await expect(page.getByRole("region", { name: "From idea" })).toHaveCount(0);
});

test("a promoted idea keeps its place and links, and can be unlinked", async ({ page }) => {
  await open(page);
  // Where it lies on the board, whatever part of that shows.
  const place = () =>
    page.locator('.react-flow__node[data-id="imist"]').evaluate(({ style }) => style.transform);
  const before = await place();
  await inspectIdea(page, card(page, "Mist, Event"));
  await button(page, "Promote to scene").press("Enter");
  await expect(button(page, "Promote to scene")).toBeFocused();
  await expect(lines(page)).toHaveCount(3);
  expect(await place()).toBe(before);
  await button(page, "Unlink the scene Mist").press("Enter");
  await expectSaid(page, "Mist is no longer linked to the scene Mist.");
  await expect(inStory(page).getByRole("combobox", { name: "Tag" })).toBeFocused();
  await expect(show(page).getByRole("option", { name: "Unused (3)" })).toHaveCount(1);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true });

  test("ideas are filtered and tagged by touch, and nothing is wider than the page", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await open(page);
    await show(page).selectOption("unused");
    await expect(cards(page)).toHaveCount(3);
    await card(page, "Fog, Event").tap();
    await button(page, "Idea Inspector").tap();
    await inStory(page).getByRole("combobox", { name: "Tag" }).selectOption("tlove");
    await button(page, "Add tag").tap();
    await expect(cards(page)).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
  });
});
