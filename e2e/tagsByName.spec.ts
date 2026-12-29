import { expect, test, type Page } from "@playwright/test";
import type { Story, Tag } from "../src/model/story.ts";
import { BUILT_IN } from "../src/model/tagTypes.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

// Everything here goes by roles, names and keys, as a screen reader or an app for speech does it.

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const said = (page: Page, words: string) =>
  expect(page.getByRole("status").filter({ hasText: words })).toHaveText(words);

/** Kindness is in two scenes of the same title. Kind Tom is in Rose. Nobody has the Bell. */
function tagged(): Story {
  const tag = (id: string, name: string, type: string, otherNames: string[] = []): Tag => ({
    id,
    name,
    type,
    icon: "",
    description: "",
    color: "#d6e4f7",
    otherNames,
    notes: "",
  });
  const has: Record<string, string> = { sash: "tkindness", ssnow: "tkindness", srose: "ttom" };
  const story = example();
  return {
    ...story,
    tags: [
      tag("tkindness", "Kindness", BUILT_IN.emotion, ["Mercy", "Pity"]),
      tag("ttom", "Kind Tom", BUILT_IN.character),
      tag("tbell", "Bell", BUILT_IN.object),
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      title: scene.id === "sash" || scene.id === "ssnow" ? "The invitation" : scene.title,
      tags: scene.id in has ? [{ tag: has[scene.id], intensity: 1, role: "", passage: "" }] : [],
    })),
  };
}

async function openTags(page: Page) {
  await openScenes(page, tagged());
  await page.getByRole("tab", { name: "Tags" }).click();
}

test("a tag is found, opened and given another type", async ({ page }) => {
  await openTags(page);
  const search = page.getByRole("searchbox", { name: "Search tags" });
  await search.fill("kind");
  await said(page, "2 of 3 tags match.");
  await search.fill("kindn");
  await said(page, "1 of 3 tags matches.");
  await page.getByRole("region", { name: "Emotion" }).getByRole("button").press("Enter");
  await said(page, "Kindness is open: Emotion, 2 scenes.");
  await expect(button(page, "Kindness 2 scenes")).toHaveAttribute("aria-current", "true");
  await page.getByRole("combobox", { name: "Type" }).selectOption("Theme");
  await expect(page.getByRole("region", { name: "Theme" }).getByRole("button")).toHaveText(
    "Kindness2 scenes",
  );
  await search.fill("");
  await expect(page.getByText("tags match")).toHaveCount(0);
  await expectAccessible(page);
});

test("a type says what removing it does, and Escape cancels", async ({ page }) => {
  await page.clock.install();
  await openTags(page);
  await page.getByText("Types of tags").press("Enter");
  const remove = button(page, "Remove the type Emotion");
  await remove.press("Enter");
  await said(page, "Remove Emotion? 1 tag will be Unknown. Press again to confirm.");
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();
  await expect(field(page, "Name of the type Emotion")).toBeVisible();

  await page.keyboard.press("Enter");
  await expect(button(page, "Remove Emotion? 1 tag will be Unknown.")).toBeFocused();
  await page.keyboard.press("Enter");
  await said(page, "Emotion removed. 1 tag is Unknown now.");
  await expect(button(page, "Remove the type Scene type")).toBeFocused();
  await expect(page.getByRole("region", { name: "Unknown" })).toContainText("Kindness");
  await page.clock.runFor(1000);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.getByRole("region", { name: "Emotion" })).toContainText("Kindness");

  await field(page, "New type").fill(" theme ");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveText("There is already a type “Theme”.");
  await page.keyboard.press("Escape");
  await field(page, "New type").fill("Place");
  await page.keyboard.press("Enter");
  await said(page, "The type Place added.");
});

test("a new tag says what became of its name", async ({ page }) => {
  await openTags(page);
  await button(page, "+ New tag").press("Enter");
  await page.keyboard.press("Enter");
  await said(page, "A tag needs a name.");
  await page.keyboard.type("Fog");
  await page.keyboard.press("Enter");
  await said(page, "Fog added.");
  await expect(button(page, "Fog 0 scenes")).toBeFocused();
  await button(page, "+ New tag").press("Enter");
  await page.keyboard.type("kindness");
  await page.keyboard.press("Enter");
  await said(page, "There is already a tag “Kindness”. It is open.");

  await button(page, "Delete the tag Kindness").press("Enter");
  await said(page, "Delete tag from 2 scenes? Press again to confirm.");
  await page.keyboard.press("Enter");
  await said(page, "Kindness deleted. Kind Tom is open: Character, 1 scene.");
  await expect(button(page, "Kind Tom 1 scene")).toBeFocused();
});

test("scenes of the same title are told apart, and the focus stays in its list", async ({
  page,
}) => {
  await openTags(page);
  await button(page, "Kindness 2 scenes").press("Enter");
  const second = "The invitation, 2 of 2 in Arrival";
  await expect(page.getByLabel(`Role in this scene, ${second}`)).toBeVisible();
  await field(page, `Intensity, ${second}`).fill("9");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");

  await button(page, "Remove the name Mercy").press("Enter");
  await said(page, "The name Mercy removed.");
  await expect(button(page, "Remove the name Pity")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(field(page, "Add another name")).toBeFocused();

  await button(page, `Untag ${second}`).press("Enter");
  await said(page, `Kindness taken off ${second}.`);
  // Now there is only one, so that its title is enough.
  await expect(button(page, "Untag The invitation")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Read only its scenes")).toBeFocused();
});

test("the filter in Scenes says what it does, and is cleared with the keys", async ({ page }) => {
  await openScenes(page, tagged());
  const chip = button(page, "Kindness 2");
  await chip.press("Enter");
  await said(page, "Filtering: scenes tagged Kindness — 2 of 5 shown, others dimmed");
  await button(page, "Clear filter").press("Enter");
  await said(page, "Nothing is filtered now.");
  await expect(page.getByRole("tab", { name: "Scenes" })).toBeFocused();
  await expect(chip).toHaveAttribute("aria-pressed", "false");

  await field(page, "Add tag").fill("Fog");
  await page.keyboard.press("Enter");
  await said(page, "Fog added.");
  await button(page, "Delete Fog").press("Enter");
  await said(page, "Fog deleted.");
  await expect(field(page, "Add tag")).toBeFocused();
  await button(page, "Delete Kindness from 2 scenes").press("Enter");
  await said(page, "Delete Kindness from 2 scenes? Press again to confirm.");
  await page.keyboard.press("Escape");
  await expect(chip).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a type is removed by touch, and nothing is wider than the page", async ({ page }) => {
    await openTags(page);
    await page.getByText("Types of tags").tap();
    await button(page, "Remove the type Emotion").tap();
    await button(page, "Remove Emotion? 1 tag will be Unknown.").tap();
    await said(page, "Emotion removed. 1 tag is Unknown now.");
    await button(page, "Kindness 2 scenes").tap();
    await expectAccessible(page);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
});
