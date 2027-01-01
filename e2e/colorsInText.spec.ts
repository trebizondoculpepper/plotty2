import { expect, test, type Locator, type Page } from "@playwright/test";
import { editIdea } from "../src/model/ideas.ts";
import { addNote } from "../src/model/passages.ts";
import type { Story } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { pick, picker } from "./picker.ts";
import { toMargin } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";
import { placeNotes } from "./textOptions.ts";

/** Ash has a note on "first bell" in its main text, and a précis. */
function withNote(): Story {
  const story = example();
  const text = "<p>The first bell rings.</p><p>Nobody hears it.</p>";
  const highlighted = (id: string) =>
    text.replace("first bell", `<mark data-n="${id}">first bell</mark>`);
  const scenes = story.scenes.map((scene) =>
    scene.id === "sash" ? { ...scene, text, precis: "<p>Slow fog comes.</p>" } : scene,
  );
  const { story: noted, thing } = done(
    addNote({ ...story, scenes }, "sash", "text", { words: "first bell", highlighted }),
  );
  return done(editIdea(noted, thing.id, { text: "<p>Which bell?</p>" })).story;
}

const notes = (page: Page) => page.getByRole("list", { name: "Notes on Ash", exact: true });
const textOf = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const tool = (page: Page, of: string, name: string) =>
  page
    .getByRole("toolbar", { name: `Format of ${of}`, exact: true })
    .getByRole("button", { name, exact: true });
const own = (place: Locator) =>
  place.evaluate((element: HTMLElement) => element.style.getPropertyValue("--own"));
const LIME = LABELS.colors.find(({ name }) => name === "Lime")?.color;
const WORDS = "Text colour of the selected words";

async function open(page: Page) {
  await openScenes(page, withNote());
  await view(page, "Text").click();
  await expect(notes(page).getByRole("listitem")).toBeVisible();
}

test("words on the page, in a précis and in a note of the margin keep their place", async ({
  page,
}) => {
  await open(page);
  await notes(page)
    .getByRole("button", { name: /^Note 1 on/ })
    .click();
  for (const [name, words] of [
    ["Main text of Ash", "Nobody"],
    ["Précis of Ash", "Slow"],
    ["Note on “first bell”", "Which"],
  ]) {
    const field = textOf(page, name);
    await field.getByText(words).dblclick({ position: { x: 12, y: 8 } });
    await expect.poll(() => page.evaluate(() => getSelection()?.toString().trim())).toBe(words);
    const before = await page.evaluate(() => window.scrollY);
    await tool(page, name, "Text colour").click();
    await expect(picker(page, WORDS)).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
    await pick(page, WORDS, "Red");
    await expect(field.locator('span[style*="color"]')).toHaveText(words);
    await expect(field).toBeFocused();
    await expect.poll(() => page.evaluate(() => getSelection()?.toString().trim())).toBe(words);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await tool(page, name, "Text colour").focus();
    await page.keyboard.press("Enter");
    await pick(page, WORDS, "Default");
    await expect(tool(page, name, "Text colour")).toBeFocused();
  }
});

test("a note has the picker in the margin, in the list and in its own window", async ({ page }) => {
  await open(page);
  const color = button(page, "Colour of the note on “first bell”");
  const inMargin = notes(page).getByRole("listitem");
  const choose = async (name: string) => {
    await color.press("Enter");
    await expect(picker(page, "Colour of Which bell?")).toBeInViewport({ ratio: 1 });
    await pick(page, "Colour of Which bell?", name);
    // The note is still open, and what was pressed has the focus.
    await expect(color).toBeFocused();
  };
  const closed = page.getByRole("button", { name: /^Note 1 on/ });
  await closed.press("Enter");
  await choose("Lime");
  expect(await own(inMargin.locator("[data-paint]").first())).toBe(LIME);
  await expect(textOf(page, "Note on “first bell”")).toHaveText("Which bell?");

  await button(page, "Detach note on “first bell”").press("Enter");
  await choose("Deep blue");
  await toMargin(page.getByRole("region", { name: /^Margin note 1 on/ }));

  await placeNotes(page, "Floating");
  const panel = page.getByRole("region", { name: "Margin notes", exact: true });
  if ((await color.count()) === 0) await panel.getByRole("button", { name: /^Note 1 on/ }).click();
  await choose("Lime");
  await expectAccessible(page);
  // The card in Ideas is the same thing.
  await view(page, "Ideas").click();
  expect(await own(page.locator(".react-flow__node [data-paint]"))).toBe(LIME);
});
