import { chooseType, openTag, typeOf } from "./tagType.ts";
import type { TagTypeId } from "../src/model/tagTypes.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectSaid } from "./byName.ts";
import type { Story, Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";
import { expectAutosaved } from "./autosaved.ts";

// Everything here goes by roles, names and keys, as a screen reader or an app for speech does it.

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const said = (page: Page, words: string) =>
  expect(page.getByRole("status").filter({ hasText: words })).toHaveText(words);

/** Kindness is in two scenes of the same title. Kind Tom is in Rose. Nobody has the Bell. */
function tagged(): Story {
  const tag = (id: string, name: string, type: TagTypeId, otherNames: string[] = []): Tag => ({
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
      tag("tkindness", "Kindness", "emotion", ["Mercy", "Pity"]),
      tag("ttom", "Kind Tom", "character"),
      tag("tbell", "Bell", "thing"),
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      title: scene.id === "sash" || scene.id === "ssnow" ? "The invitation" : scene.title,
      tags: scene.id in has ? [{ tag: has[scene.id], intensity: 1, role: "", passage: "" }] : [],
    })),
  };
}

/** Mara is in Ash with +2, the stranger with −4 and the guest with +4. The guest is in Rose too. */
function alike(): Story {
  const story = tagged();
  const names = ["Mara", "The stranger", "The guest"];
  const [one, ...rest] = story.tags;
  const tags = names.map((name, i): Tag => ({
    ...one,
    id: `tag${i}`,
    name,
    type: i === 1 ? "thing" : "character",
    otherNames: [],
    description: i === 2 ? "" : `<p>About ${name}.</p>`,
    notes: i === 0 ? "Ask Jo." : "",
  }));
  const links = [2, -4, 4].map((intensity, i) => ({
    tag: `tag${i}`,
    intensity,
    role: ["dances", "", "is asked for"][i],
    passage: "",
  }));
  return {
    ...story,
    tags: [...tags, ...rest],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      tags: scene.id === "sash" ? links : scene.id === "srose" ? [links[2]] : [],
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
  await expect(button(page, "Kindness 2 scenes")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Tab");
  await expect(button(page, "Open the tag Kindness")).toBeFocused();
  await page.keyboard.press("Enter");
  await chooseType(page, "Theme");
  await expect(page.getByRole("region", { name: "Theme" }).locator("[data-tag]")).toHaveText(
    "Kindness2 scenes",
  );
  await chooseInMenu(page, "Undo");
  await expectSaid(page, "Undone.");
  await expect(page.getByRole("region", { name: "Emotion" }).locator("[data-tag]")).toHaveText(
    "Kindness2 scenes",
  );
  await search.fill("");
  await expect(page.getByText("tags match")).toHaveCount(0);
  await expectAccessible(page);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a type is chosen by touch, and nothing is wider than the page", async ({ page }) => {
    await openTags(page);
    await button(page, "Kindness 2 scenes").tap();
    await button(page, "Open the tag Kindness").tap();
    await typeOf(page).tap();
    const theme = page.getByRole("option", { name: "Theme", exact: true });
    await theme.tap();
    await expect(theme).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Theme" })).toContainText("Kindness");
    await expectAccessible(page);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
});

test("tags are merged with the keys after a look at the result, which cancelling and Undo leave alone", async ({
  page,
}) => {
  await openScenes(page, alike());
  await page.getByRole("tab", { name: "Tags" }).click();
  await openTag(page, "Mara");
  const merging = page.getByRole("dialog", { name: "Merge tags" });
  const choice = (name: string) => merging.getByRole("checkbox", { name, exact: true });
  const result = merging.getByRole("region", { name: "What you get" });
  await button(page, "Merge with other tags…").press("Enter");
  await expect(choice("Mara")).toBeChecked();
  await expect(choice("Mara")).toHaveAccessibleDescription("1, stays");
  await expect(merging.getByRole("button", { name: "Merge", exact: true })).toBeDisabled();
  await expect(result).toContainText("Choose at least two tags.");

  // Another order than that of the list.
  await choice("The stranger").press("Space");
  await said(page, "The stranger is number 2. 2 tags become Mara, in 1 scene.");
  await expect(result).toContainText("intensity −4, the strongest of +2 and −4. Role: dances.");
  await choice("Mara").press("Space");
  await said(page, "Mara left out. Choose at least two tags.");
  await merging.getByRole("searchbox").fill("guest");
  await merging.getByRole("searchbox").press("Enter");
  await choice("The guest").press("Space");
  await merging.getByRole("searchbox").fill("");
  await choice("Mara").press("Space");
  await said(page, "Mara is number 3. 3 tags become The stranger, in 2 scenes.");
  await expect(choice("The stranger")).toHaveAccessibleDescription("1, stays");
  await expect(result).toContainText("Other names: The guest, Mara.");
  await expect(result).toContainText("About The stranger.");
  await expect(result).toContainText(
    "intensity +4, the strongest of −4, +4 and +2. Role: is asked for; dances.",
  );
  await expect(result).toContainText("1 other scene has only one of them");
  await expect(result).toContainText("Mara: its type and notes.");
  await expectAccessible(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await expectAccessible(page);
  await page.setViewportSize({ width: 1280, height: 800 });

  await page.keyboard.press("Escape");
  await expect(merging).toHaveCount(0);
  await expect(button(page, "Merge with other tags…")).toBeFocused();
  await expect(button(page, "The guest 2 scenes")).toBeVisible();
  await button(page, "Merge with other tags…").press("Enter");
  await choice("The guest").press("Space");
  await choice("Mara").press("Space");
  await choice("The stranger").press("Space");
  await choice("Mara").press("Space");
  await merging.getByRole("button", { name: "Merge 3 tags" }).press("Enter");
  await said(page, "3 tags are now The guest, in 2 scenes.");
  const kept = button(page, "The guest 2 scenes");
  await expect(kept).toBeVisible();
  await expect(page.getByRole("region", { name: "Tag Inspector" })).toBeFocused();
  await expect(page.locator("button[data-tag]")).toHaveCount(4);
  const names = page.getByRole("region", { name: "Other names" });
  await expect(names.getByRole("listitem")).toHaveText([/The stranger/, /Mara/]);
  await expect(page.getByRole("textbox", { name: "Intensity, The invitation" })).toHaveValue("4");

  await expectAutosaved(page);
  await page.reload();
  await page.getByRole("tab", { name: "Tags" }).click();
  await expect(kept).toBeVisible();
  await expect(page.locator("button[data-tag]")).toHaveCount(4);
  await chooseInMenu(page, "Undo");
  await expect(page.locator("button[data-tag]")).toHaveCount(6);
  await openTag(page, "Mara");
  await expect(page.getByRole("textbox", { name: "Notes" })).toHaveValue("Ask Jo.");
});

test("the list shows tags of one type, and the selected one until another is", async ({ page }) => {
  const story = tagged();
  const fix: Tag = { ...story.tags[2], id: "tfix", name: "Fix this", type: "utility" };
  await openScenes(page, { ...story, tags: [...story.tags, fix] });
  await page.getByRole("tab", { name: "Tags", exact: true }).click();
  const type = page.getByRole("combobox", { name: "Type", exact: true });
  const tag = (name: string) => page.locator("button[data-tag]", { hasText: name });
  const stays = page.getByText("“Fix this” stays here until you select another tag.");
  await expect(type).toHaveValue("");
  await expect(tag("Fix this")).toBeVisible();

  await type.focus();
  await page.keyboard.type("Util");
  await expect(type).toHaveValue("utility");
  await said(page, "1 of 4 tags matches.");
  await expect(tag("Bell")).toHaveCount(0);
  await expect(stays).toHaveCount(0);

  await openTag(page, "Fix this");
  await chooseType(page, "Theme");
  await expect(typeOf(page)).toBeFocused();
  await expect(page.getByRole("region", { name: "Theme" })).toContainText("Fix this");
  await expect(stays).toBeVisible();
  await said(page, "0 of 4 tags match.");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(tag("Fix this")).toBeFocused();
  await chooseInMenu(page, "Undo");
  await expect(page.getByRole("region", { name: "Utility" })).toContainText("Fix this");
  await expect(type).toHaveValue("utility");

  // Selecting another one lets it go.
  await type.selectOption({ label: "Emotion (1)" });
  await expect(stays).toBeVisible();
  await tag("Kindness").press("Enter");
  await expect(tag("Fix this")).toHaveCount(0);

  // A type without a tag, in a narrow window, and a new tag that ends the filter.
  await type.selectOption({ label: "Event (0)" });
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(page.getByText("“Kindness” stays here until you select another tag.")).toBeVisible();
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await button(page, "+ New tag").press("Enter");
  await page.keyboard.type("Ember");
  await page.keyboard.press("Enter");
  await expect(type).toHaveValue("");
  await expect(tag("Ember")).toBeFocused();
  await expect(tag("Bell")).toBeVisible();
});
