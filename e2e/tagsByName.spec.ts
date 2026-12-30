import { chooseType, typeOf } from "./tagType.ts";
import type { TagTypeId } from "../src/model/tagTypes.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectSaid } from "./byName.ts";
import type { Story, Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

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
  await chooseType(page, "Theme");
  await expect(page.getByRole("region", { name: "Theme" }).getByRole("button")).toHaveText(
    "Kindness2 scenes",
  );
  await chooseInMenu(page, "Undo");
  await expectSaid(page, "Undone.");
  await expect(page.getByRole("region", { name: "Emotion" }).getByRole("button")).toHaveText(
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
