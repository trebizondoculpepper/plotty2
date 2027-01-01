import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseType } from "./tagType.ts";

// Everything here goes by roles, names and keys, as a screen reader or an app for speech does it.

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const said = (page: Page, words: string) =>
  expect(page.getByRole("status").filter({ hasText: words })).toHaveText(words);
const web = (page: Page) => page.getByRole("group", { name: "Encounters", exact: true });
const editTitle = (page: Page) =>
  page.getByRole("region", { name: "Scene Inspector" }).getByRole("textbox", { name: "Title" });

/** Kindness is in Ash, Snow and Fog. Envy is in Snow. Two scenes have the title "The ball". */
function tagged(): Story {
  const story = example();
  const look = { type: "theme" as const, icon: "", description: "", otherNames: [], notes: "" };
  const links: Record<string, readonly (readonly [string, string])[]> = {
    sash: [["tkind", "seen"]],
    ssnow: [
      ["tkind", ""],
      ["tenvy", "grows"],
    ],
    sfog: [["tkind", "rewarded"]],
  };
  return {
    ...story,
    tags: [
      { ...look, id: "tkind", name: "Kindness", color: "#1565c0" },
      { ...look, id: "tenvy", name: "Envy", color: "#aa3333" },
      { ...look, id: "tcat", name: "Cat", color: "#228833" },
    ],
    scenes: story.scenes.map((one) => ({
      ...one,
      title: one.id === "sash" || one.id === "ssnow" ? "The ball" : one.title,
      tags: (links[one.id] ?? []).map(([tag, role]) => ({ tag, intensity: 1, role })),
    })),
  };
}

async function openThreads(page: Page) {
  await openScenes(page, tagged());
  await page.getByRole("tab", { name: "Threads" }).press("Enter");
}

test("a thread is followed from scene to scene, and is still there afterwards", async ({
  page,
}) => {
  await openThreads(page);
  const list = page.getByRole("region", { name: "Tags to show" });
  await list.getByRole("searchbox", { name: "Search tags" }).fill("kind");
  await said(page, "1 of 3 tags matches.");
  const kindness = list.getByRole("button", { name: "Kindness", exact: true });
  await kindness.press("Enter");
  await expect(kindness).toHaveAttribute("aria-pressed", "true");

  const boxes = page
    .getByRole("region", { name: "Kindness", exact: true })
    .getByRole("listitem")
    .getByRole("button");
  await expect(boxes).toHaveCount(3);
  await expect(boxes.nth(0)).toHaveAccessibleName(/^Introduced — The ball\s*seen$/);
  await expect(boxes.nth(0)).toHaveAccessibleDescription("1 of 2 in Arrival, intensity 1");
  await expect(boxes.nth(1)).toHaveAccessibleName("Last seen — The ball");
  await expect(boxes.nth(1)).toHaveAccessibleDescription("2 of 2 in Arrival, intensity 1, no role");
  await expect(boxes.nth(2)).toHaveAccessibleName(/^Unplaced — Fog\s*rewarded$/);
  await expect(page.getByText("not seen in the last scene").first()).toBeVisible();

  await boxes.nth(2).press("Enter");
  await expect(editTitle(page)).toHaveValue("Fog");
  await page.keyboard.press("Escape");
  await expect(boxes.nth(2)).toBeFocused();
  await expect(kindness).toHaveAttribute("aria-pressed", "true");
  await kindness.press("Enter");
  await expect(kindness).toHaveAttribute("aria-pressed", "false");
  await expectAccessible(page);
});

test("Encounters says in words where the tags meet", async ({ page }) => {
  await openThreads(page);
  await page.getByRole("tab", { name: "Encounters" }).press("Enter");
  const names = page.getByRole("list", { name: "Tags in Encounters" });
  await expect(names.getByRole("button", { name: "Kindness" })).toHaveAccessibleDescription(
    "3 scenes, not seen in the last scene",
  );
  const dots = web(page).getByRole("button");
  await expect(dots).toHaveCount(3);
  await dots.first().focus();
  // The first one selects where the focus is, as in every view.
  await page.keyboard.press("ArrowRight");
  await expect(dots.first()).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowRight");
  await expect(dots.nth(1)).toBeFocused();
  await expect(dots.nth(1)).toHaveAccessibleName("The ball");
  // Also for one that the keys and the pointer aren't on.
  await dots.first().focus();
  await expect(dots.nth(1)).toHaveAccessibleDescription(
    "2 of 2 in Arrival. Kindness: Last seen, no role, intensity 1. Envy: Introduced, grows, intensity 1.",
  );
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(dots.first()).toBeFocused();
  await dots.nth(1).press("Enter");
  await expect(editTitle(page)).toHaveValue("The ball");
  await page.keyboard.press("Escape");
  await expect(dots.nth(1)).toBeFocused();
  await expect(page.getByRole("tab", { name: "Encounters" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expectAccessible(page);
});

test("tags are shown and hidden, and the one that is picked out opens", async ({ page }) => {
  await openThreads(page);
  await button(page, "None").press("Enter");
  await said(page, "3 tags are hidden.");
  await expect(page.getByText("Choose a tag to see its thread.")).toBeVisible();
  await page.getByRole("checkbox", { name: "Show Envy" }).press("Space");
  await said(page, "1 tag shows.");
  await button(page, "Kindness").press("Enter");
  await button(page, "Open the tag Kindness").press("Enter");

  const tag = page.getByRole("region", { name: "Tag Inspector" });
  const second = "The ball, 2 of 2 in Arrival";
  await expect(tag.getByRole("button", { name: `Last seen — ${second}` })).toBeVisible();
  await tag.getByLabel(`Role in this scene, ${second}`).fill("tested");
  await page.keyboard.press("Enter");
  await tag.getByRole("button", { name: `Untag ${second}` }).press("Enter");
  await said(page, `Kindness taken off ${second}.`);
  await expect(tag.getByRole("button", { name: "Unplaced — Fog" })).toBeFocused();
  await tag.getByRole("combobox", { name: "Scene to add" }).selectOption({ label: "Rose" });
  await tag.getByRole("button", { name: "+ Add scene" }).press("Enter");
  await said(page, "Rose now has Kindness.");
  await tag.getByRole("button", { name: "Delete the tag Kindness" }).press("Enter");
  await said(page, "Delete Kindness? The scenes stay. Press again to confirm.");
  await page.keyboard.press("Escape");
  await expect(tag.getByRole("button", { name: "Delete the tag Kindness" })).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(tag).toHaveCount(0);
  await expect(button(page, "Open the tag Kindness")).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a tag is picked out and opened by touch", async ({ page }) => {
    await openScenes(page, tagged());
    const more = page.getByRole("button", { name: /^More/ });
    if (await more.isVisible()) await more.tap();
    await page.getByRole("tab", { name: "Threads" }).or(button(page, "Threads")).first().tap();
    await button(page, "Kindness").first().tap();
    await button(page, "Open the tag Kindness").tap();
    await expect(page.getByRole("region", { name: "Tag Inspector" })).toBeVisible();
    await expectAccessible(page);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
});

test("Threads shows tags of some kinds, and all as before after that", async ({ page }) => {
  const story = tagged();
  const kind = { tenvy: "emotion", tcat: "character" } as const;
  await openScenes(page, {
    ...story,
    tags: story.tags.map((tag) =>
      tag.id === "tenvy" || tag.id === "tcat" ? { ...tag, type: kind[tag.id] } : tag,
    ),
  });
  await page.getByRole("tab", { name: "Threads" }).click();
  const list = page.getByRole("region", { name: "Tags to show" });
  const tag = (name: string) => list.getByRole("checkbox", { name: `Show ${name}`, exact: true });
  const lane = (name: string) => page.getByRole("region", { name, exact: true });
  const lanes = () => page.getByRole("region").filter({ has: page.getByTitle("Open this tag") });
  const box = (name: string) => page.getByRole("checkbox", { name, exact: true });
  await tag("Kindness").uncheck();
  await tag("Cat").check();
  await expect(lanes()).toHaveCount(2);

  await button(page, "Tag kind: All but Utility").press("Enter");
  await expect(box("All but Utility")).toBeFocused();
  await expect(box("All but Utility")).toBeChecked();
  await expectAccessible(page);
  await page.keyboard.press("ArrowDown");
  await expect(box("All kinds")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(box("Character, 1 tag")).toBeFocused();
  await page.keyboard.press("Space");
  await said(page, "1 of 3 tags matches.");
  await expect(box("All but Utility")).not.toBeChecked();
  await box("Emotion, 1 tag").check();
  await page.keyboard.press("Escape");
  const chooser = button(page, "Tag kind: 2 of 12");
  await expect(chooser).toBeFocused();
  await expect(chooser).toHaveAccessibleDescription("Character, Emotion");
  await expect(lanes()).toHaveCount(2);
  await expect(tag("Kindness")).toHaveCount(0);
  // The search and the ticks work on what shows.
  await list.getByRole("searchbox", { name: "Search tags" }).fill("env");
  await expect(tag("Cat")).toHaveCount(0);
  await button(page, "None").click();
  await expect(lane("Envy")).toHaveCount(0);
  await button(page, "All").click();
  await expect(lane("Envy")).toBeVisible();
  await list.getByRole("searchbox", { name: "Search tags" }).fill("");

  // A kind that no tag is of.
  await chooser.click();
  await box("Character, 1 tag").uncheck();
  await box("Emotion, 1 tag").uncheck();
  await expect(box("All but Utility")).toBeChecked();
  await box("Premise, 0 tags").check();
  await page.keyboard.press("Escape");
  await expect(page.getByText("No tag is of this kind.")).toBeVisible();
  // It goes for Encounters too, and Kindness is as it was.
  await page.getByRole("tab", { name: "Encounters" }).click();
  await expect(page.getByText("No tag is of this kind.")).toBeVisible();
  await button(page, "Tag kind: Premise").click();
  await box("All but Utility").check();
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Threads" }).click();
  await expect(lanes()).toHaveCount(2);
  await expect(tag("Kindness")).not.toBeChecked();
});

test("Utility tags show in both views only when they are asked for", async ({ page }) => {
  const story = tagged();
  const check = { ...story.tags[2], id: "tcheck", name: "Check this", type: "utility" } as const;
  await openScenes(page, {
    ...story,
    tags: [...story.tags, check as Story["tags"][number]],
    scenes: story.scenes.map((one) =>
      one.id === "srose" || one.id === "ssnow"
        ? { ...one, tags: [...one.tags, { tag: "tcheck", intensity: 1, role: "" }] }
        : one,
    ),
  });
  await page.getByRole("tab", { name: "Threads" }).click();
  const list = page.getByRole("region", { name: "Tags to show" });
  const tag = (name: string) => list.getByRole("checkbox", { name: `Show ${name}`, exact: true });
  const box = (name: string) => page.getByRole("checkbox", { name, exact: true });
  const lane = page.getByRole("region", { name: "Check this", exact: true });
  const dots = web(page).getByRole("button", { name: "Rose" });
  await expect(tag("Kindness")).toBeVisible();
  await expect(tag("Check this")).toHaveCount(0);
  await expect(lane).toHaveCount(0);
  await page.getByRole("tab", { name: "Encounters" }).click();
  await expect(web(page)).toBeVisible();
  await expect(tag("Check this")).toHaveCount(0);

  await button(page, "Tag kind: All but Utility").press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await said(page, "4 of 4 tags match.");
  await expect(box("All kinds")).toBeChecked();
  await expect(box("All but Utility")).not.toBeChecked();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(button(page, "Tag kind: All")).toBeFocused();
  await expect(tag("Check this")).toBeChecked();
  await expect(dots).toBeVisible();
  await page.getByRole("tab", { name: "Threads" }).click();
  await expect(lane).toBeVisible();

  // Only those, and then none of them again.
  await button(page, "Tag kind: All").press("Enter");
  await expect(box("All kinds")).toBeFocused();
  await box("All kinds").uncheck();
  await said(page, "3 of 4 tags match.");
  await box("Utility, 1 tag").check();
  await page.keyboard.press("Escape");
  await expect(button(page, "Tag kind: Utility")).toBeFocused();
  await expect(tag("Kindness")).toHaveCount(0);
  await expect(lane).toBeVisible();
  await button(page, "Tag kind: Utility").press("Enter");
  await box("All but Utility").check();
  await page.keyboard.press("Escape");
  await expect(lane).toHaveCount(0);

  // A tag goes as its type changes, and comes back with that.
  const kindness = page.getByRole("region", { name: "Kindness", exact: true });
  await button(page, "Kindness").last().click();
  await chooseType(page, "Utility");
  await expect(kindness).toHaveCount(0);
  await chooseType(page, "Theme");
  await expect(kindness).toBeVisible();
  await page.keyboard.press("Escape");

  // The scene that has nothing else is where it was.
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await expect(page.getByRole("button", { name: /Rose/ }).first()).toBeVisible();
});

test("every kind of tag can be reached in a narrow, low window", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await openScenes(page, tagged());
  await page.getByRole("tab", { name: "Threads" }).click();
  await button(page, "Tag kind: All but Utility").press("Enter");
  await page.keyboard.press("End");
  const last = page.getByRole("checkbox", { name: "Unknown, 0 tags" });
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  const chooser = button(page, "Tag kind: 2 of 12");
  await expect(chooser).toBeFocused();
  await expect(chooser).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const width of [1300, 320]) {
  test(`what is chosen goes along between Threads and Encounters at ${width} pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openScenes(page, tagged());
    const view = (name: string) =>
      page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name, exact: true });
    const list = page.getByRole("region", { name: "Tags to show" });
    const picked = (name: string) => list.getByRole("button", { name, exact: true });
    const scene = page.locator("[data-scene-row] [data-scene], [data-dot]");
    const box = (name: string) => page.getByRole("checkbox", { name, exact: true });

    // Straight to it, and chosen there.
    await view("Encounters").click();
    await expect(page.getByRole("heading", { name: "Encounters", level: 2 })).toBeVisible();
    await list.getByRole("combobox", { name: "Order" }).selectOption("By name");
    await button(page, "Tag kind: All but Utility").click();
    await box("Character, 0 tags").check();
    await box("Theme, 3 tags").check();
    await page.keyboard.press("Escape");
    await picked("Envy").click();
    await scene.first().click();
    await scene.last().click({ modifiers: ["ControlOrMeta"] });
    const chosen = await scene
      .and(page.locator('[aria-pressed="true"]'))
      .evaluateAll((all) => all.map((one) => one.getAttribute("data-scene")));
    expect(chosen).toHaveLength(2);

    for (const name of ["Threads", "Encounters"]) {
      // One after the other is the point.
      /* oxlint-disable no-await-in-loop */
      await view(name).click();
      await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
      await expect(list.getByRole("combobox", { name: "Order" })).toHaveValue("name");
      await expect(button(page, "Tag kind: 2 of 12")).toBeVisible();
      await expect(picked("Envy")).toHaveAttribute("aria-pressed", "true");
      for (const id of chosen) {
        await expect(page.locator(`[data-scene="${id}"]`).first()).toHaveAttribute(
          "aria-pressed",
          "true",
        );
      }
      await expect(button(page, "Clear filters")).toBeVisible();
      await expectAccessible(page);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth);
      expect(await wide()).toBeLessThanOrEqual(width);
      /* oxlint-enable no-await-in-loop */
    }

    // Any other view ends it, as before.
    await view("Tags").click();
    await view("Threads").click();
    await expect(picked("Envy")).toHaveAttribute("aria-pressed", "false");
    await expect(button(page, "Tag kind: All but Utility")).toBeVisible();
    await expect(scene.and(page.locator('[aria-pressed="true"]'))).toHaveCount(0);
  });
}

test("the search goes straight to Encounters", async ({ page }) => {
  await openScenes(page, tagged());
  await page.getByRole("combobox", { name: "Search" }).fill("Encounters");
  await page
    .getByRole("option", { name: /^Encounters/ })
    .first()
    .click();
  await expect(web(page)).toBeVisible();
});
