import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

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
  await button(page, "Encounters").press("Enter");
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
  await expect(button(page, "Encounters")).toHaveAttribute("aria-pressed", "true");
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

  const tag = page.getByRole("region", { name: "Tag window" });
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
  await tag.getByRole("button", { name: "Delete this tag" }).press("Enter");
  await said(page, "Delete Kindness? The scenes stay. Press again to confirm.");
  await page.keyboard.press("Escape");
  await expect(tag.getByRole("button", { name: "Delete this tag" })).toBeFocused();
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
    await expect(page.getByRole("region", { name: "Tag window" })).toBeVisible();
    await expectAccessible(page);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
});
