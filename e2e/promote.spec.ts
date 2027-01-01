import { typeOf } from "./tagType.ts";
import { fromLines } from "../src/model/richText.ts";
import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { inspectIdea, inspectorNamed, inspectorTab, keepAcross } from "./inspector.ts";
import { expectSaid } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { expectTitle } from "./storyTitle.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const board = (page: Page) => page.getByRole("region", { name: "Board" });
const card = (page: Page, words: string) => board(page).getByRole("button", { name: words });
const inStory = (page: Page) => page.getByRole("region", { name: "In the story" });
const column = (page: Page) => page.getByRole("region", { name: "Turn into scenes" });
const place = (page: Page, title: string) =>
  column(page).getByRole("listitem").filter({ hasText: title });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const editor = (page: Page) => inspectorNamed(page, /^Scene Inspector/);

function withIdeas(...ideas: readonly Partial<Idea>[]): Story {
  return {
    ...example(),
    ideas: ideas.map((idea, i) => ({
      id: `i${i}`,
      text: `Idea ${i}`,
      type: "event",
      x: 14 + 146 * i,
      y: 14,
      where: "board",
      reason: "",
      tags: [],
      became: [],
      belongsTo: [],
      color: null,
      drawing: "",
      passages: [],
      ...idea,
    })),
  };
}

async function open(page: Page, story: Story) {
  await page.clock.install();
  await openScenes(page, story);
  await page.getByRole("tab", { name: "Ideas" }).click();
  await page.clock.runFor(1000);
}

async function hold(page: Page, from: Locator, onto: Locator) {
  const [start, end] = [await from.boundingBox(), await onto.boundingBox()];
  if (!start || !end) throw new Error("Not on the page");
  await page.mouse.move(start.x + 20, start.y + 20);
  await page.mouse.down();
  await page.mouse.move(start.x + 30, start.y + 30);
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 5 });
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 1000 });
  });

  test("the menu makes a scene, and the two lead to each other", async ({ page }) => {
    await open(page, withIdeas({ text: fromLines("Glass slippers\nThey fit only her.") }));
    await card(page, "Glass slippers").click({ button: "right" });
    await expect(page.getByRole("menuitem")).toHaveText([
      "Idea Inspector",
      "Promote to scene",
      "Promote to tag",
      "Add to scene…",
      "New linked idea…",
      /^Change colour/,
      "Resolve",
    ]);
    await expectAccessible(page);
    await item(page, "Promote to scene").click();
    await expect(page.getByText("New unplaced scene made: Glass slippers")).toBeVisible();
    // The card stays where it is.
    await expect(card(page, "Glass slippers")).toBeFocused();
    await expect(place(page, "Glass slippers")).toBeVisible();
    await expectAccessible(page);

    await inspectIdea(page, card(page, "Glass slippers"));
    await button(page, "Scene: Glass slippers").click();
    await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue(
      "Glass slippers",
    );
    await expect(editor(page).getByRole("textbox", { name: "Précis" })).toContainText(
      "They fit only her.",
    );
    // The name is the one that the scene has now.
    await editor(page).getByRole("textbox", { name: "Title" }).fill("The ball");
    await inspectorTab(page, "right", "Glass slippers").click();
    await expect(button(page, "Scene: The ball")).toBeVisible();
    await inspectorTab(page, "right", "The ball").click();

    await keepAcross(editor(page));
    await page.getByRole("tab", { name: "Scenes" }).click();
    const back = editor(page).getByRole("region", { name: "From idea" }).getByRole("button");
    await expect(back).toHaveText(/^Glass slippers/);
    await back.click();
    await expect(page.getByRole("tab", { name: "Ideas" })).toHaveAttribute("aria-selected", "true");
    await expect(card(page, "Glass slippers")).toBeFocused();
  });

  test("an idea becomes a tag, and a scene as well", async ({ page }) => {
    await open(page, withIdeas({ text: "Glass slippers", type: "thing" }));
    await card(page, "Glass slippers").click({ button: "right" });
    await item(page, "Promote to tag").click();
    await expect(page.getByText("New tag made: Glass slippers")).toBeVisible();
    await inspectIdea(page, card(page, "Glass slippers"));
    await button(page, "Tag: Glass slippers").click();
    const tag = inspectorNamed(page, /^Tag Inspector/);
    await expect(typeOf(tag)).toHaveAccessibleName("Thing Type");
    await tag.getByRole("region", { name: "From idea" }).getByRole("button").click();
    // Beside the board it stays.
    await expect(tag).toBeVisible();
    await expect(card(page, "Glass slippers")).toBeFocused();
    await page.clock.runFor(1000);
    await card(page, "Glass slippers").click({ button: "right" });
    await item(page, "Promote to scene").click();
    await inspectIdea(page, card(page, "Glass slippers"));
    await expect(inStory(page).getByRole("listitem")).toHaveText([
      /^Tag: Glass slippers/,
      /^Scene: Glass slippers/,
    ]);
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await expect(place(page, "Glass slippers")).toHaveCount(0);
    await expect(card(page, "Glass slippers")).toBeVisible();
  });

  test("a tag that has the name is linked instead of a new one", async ({ page }) => {
    await open(
      page,
      withIdeas({ text: "Mara", type: "character" }, { text: "mara", type: "location" }),
    );
    await card(page, "Mara, Character").click({ button: "right" });
    await item(page, "Promote to tag").click();
    await card(page, "mara, Location").click({ button: "right" });
    await item(page, "Promote to tag").click();
    await expect(
      page.getByText("Linked to the tag: Mara. Its type is Character. The idea stays Location.", {
        exact: true,
      }),
    ).toBeVisible();
    await inspectIdea(page, card(page, "mara, Location"));
    await button(page, "Tag: Mara").click();
    const tag = inspectorNamed(page, /^Tag Inspector/);
    await expect(tag.getByRole("region", { name: "From idea" }).getByRole("button")).toHaveCount(2);
  });

  test("the keys open the menu, and a dialog asks for the scene", async ({ page }) => {
    const story = withIdeas({ text: "Fog bank" });
    await open(page, {
      ...story,
      scenes: story.scenes.map((scene) =>
        scene.title === "Snow" ? { ...scene, precis: "<p><strong>It snows.</strong></p>" } : scene,
      ),
    });
    await card(page, "Fog bank").focus();
    await page.keyboard.press("Shift+F10");
    await expect(item(page, "Idea Inspector")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(card(page, "Fog bank")).toBeFocused();
    await page.keyboard.press("ContextMenu");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Add to a scene" });
    const scenes = dialog.getByRole("combobox", { name: "Scene" });
    await expect(scenes).toBeFocused();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(card(page, "Fog bank")).toBeFocused();

    await page.keyboard.press("Shift+F10");
    await item(page, "Add to scene…").press("Enter");
    await scenes.selectOption("Snow");
    await button(page, "Add").click();
    await expect(page.getByText("Added to Snow").first()).toBeVisible();
    await expect(card(page, "Fog bank")).toBeFocused();
    await page.keyboard.press("Enter");
    await button(page, "Scene: Snow").click();
    const precis = editor(page).getByRole("textbox", { name: "Précis" });
    await expect(precis.locator("p")).toHaveText(["It snows.", "Fog bank"]);
    await expect(precis.locator("strong")).toHaveText("It snows.");
  });

  test("dropping on the column does the same, and marks the place", async ({ page }) => {
    await open(page, withIdeas({ text: "One" }, { text: "Two" }, { text: "Three" }));
    const fresh = column(page).getByText("+ New unplaced scene, drop an idea here");
    await hold(page, card(page, "One"), fresh);
    await expect(fresh).toHaveAttribute("data-target", "true");
    await page.mouse.up();
    await expect(fresh).toHaveAttribute("data-target", "false");
    await expect(page.getByText("New unplaced scene made: One")).toBeVisible();
    await page.clock.runFor(1000);

    await card(page, "Three").click();
    await card(page, "Two").click({ modifiers: ["Shift"] });
    await hold(page, card(page, "Two"), place(page, "Rose"));
    await expect(place(page, "Rose")).toHaveAttribute("data-target", "true");
    await page.mouse.up();
    await expect(page.getByText("2 ideas added to Rose")).toBeVisible();
    await inspectIdea(page, card(page, "Two"));
    await button(page, "Scene: Rose").click();
    await expect(editor(page).getByRole("textbox", { name: "Précis" }).locator("p")).toHaveText([
      "Three",
      "Two",
    ]);
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await inspectIdea(page, card(page, "Two"));
    await expect(inStory(page).getByRole("listitem")).toHaveCount(0);
    await inspectIdea(page, card(page, "One"));
    await expect(inStory(page).getByRole("listitem")).toHaveCount(1);
  });

  test("several cards in the grid go together, to the place that the wheel brought there", async ({
    page,
  }) => {
    const story = withIdeas({ text: "One" }, { text: "Two" });
    const [first] = story.scenes;
    const more = Array.from({ length: 40 }, (_, i) => ({
      ...first,
      id: `m${i}`,
      title: `Day ${i}`,
    }));
    await open(page, { ...story, scenes: [...story.scenes, ...more] });
    await button(page, "Grid").click();
    await card(page, "One").click();
    await card(page, "Two").click({ modifiers: ["Shift"] });
    await hold(page, card(page, "Two"), place(page, "Mist"));
    const marked = column(page).locator('[data-target="true"]');
    const before = await marked.textContent();
    await page.mouse.wheel(0, 300);
    await expect(marked).not.toHaveText(before ?? "");
    const after = await marked.textContent();
    await page.mouse.up();
    await expect(page.getByText(`2 ideas added to ${after}`)).toBeVisible();
    // The board may have moved on while the cards were held at its edge, and the pointer can't get there.
    await inspectIdea(page, card(page, "One"));
    await expect(button(page, `Scene: ${after}`)).toBeVisible();
  });

  test("a card held at the edge of a long list scrolls it", async ({ page }) => {
    const story = withIdeas({ text: "Drift" });
    const [first] = story.scenes;
    const more = Array.from({ length: 60 }, (_, i) => ({
      ...first,
      id: `m${i}`,
      title: `Day ${i}`,
    }));
    await open(page, { ...story, scenes: [...story.scenes, ...more] });
    const last = place(page, "Rose");
    await expect(last).not.toBeInViewport();
    const list = await column(page).boundingBox();
    if (!list) throw new Error("Not on the page");
    await hold(page, card(page, "Drift"), column(page));
    await page.mouse.move(list.x + 100, list.y + list.height - 30);
    await page.clock.runFor(10_000);
    await expect(last).toBeInViewport();
    await expect(last).toHaveAttribute("data-target", "true");
    await page.mouse.up();
    await expect(page.getByText("Added to Rose").first()).toBeVisible();
  });
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("a long press opens the menu", async ({ page }) => {
    await open(page, withIdeas({ text: "Glass slippers" }));
    await card(page, "Glass slippers").scrollIntoViewIfNeeded();
    const at = await card(page, "Glass slippers").boundingBox();
    if (!at) throw new Error("Not on the page");
    const touch = await page.context().newCDPSession(page);
    const touchPoints = [{ x: at.x + 40, y: at.y + 40 }];
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
    await page.clock.runFor(600);
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await item(page, "Promote to tag").tap();
    await expect(page.getByText("New tag made: Glass slippers")).toBeVisible();
    await button(page, "Idea Inspector").tap();
    await expect(button(page, "Tag: Glass slippers")).toBeVisible();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

test("a place becomes a Location with the keys, tags a scene, filters, and is saved", async ({
  page,
}) => {
  await openScenes(page, withIdeas({ text: "The pier", type: "location" }));
  await page.getByRole("tab", { name: "Ideas" }).press("Enter");
  await inspectIdea(page, card(page, "The pier, Location"));
  await button(page, "Promote to tag").press("Enter");
  await expectSaid(page, "New tag made: The pier. Its type is Location.");
  await expect(button(page, "Promote to tag")).toBeFocused();

  await page.getByRole("tab", { name: "Scenes" }).press("Enter");
  await page.getByRole("row", { name: "Snow" }).press("Enter");
  const field = { name: "+ tag" };
  await editor(page)
    .getByRole("textbox", field)
    .or(editor(page).getByRole("combobox", field))
    .fill("the pier");
  await page.keyboard.press("Enter");
  await expectSaid(page, "Tagged The pier.");
  await expect(editor(page).getByLabel("Role in this scene, The pier")).toHaveCount(1);
  await button(page, "Close Scene Inspector").press("Enter");

  const row = page.getByRole("region", { name: "Tags", exact: true });
  await row.getByRole("button", { name: /^The pier 1$/ }).press("Enter");
  await expect(page.getByText(/^Filtering: /)).toContainText("scenes tagged The pier — 1 of");

  await expectAutosaved(page);
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  const buffer = readFileSync(await (await download).path());
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
  // The story is in My Stories already, so Plotty asks what to do with the file.
  const asked = page.getByRole("dialog", { name: "“Cinder” is already in My Stories" });
  await asked.getByRole("button", { name: "Upload" }).press("Enter");
  await expectTitle(page, "Cinder (2)");
  await page.getByRole("tab", { name: "Tags" }).press("Enter");
  await expect(page.getByRole("region", { name: "Location" })).toContainText("The pier");
});
