import { expect, test, type Page } from "@playwright/test";
import { editIdea } from "../src/model/ideas.ts";
import { addNote } from "../src/model/passages.ts";
import type { Story } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";
import { chooseInText } from "./textOptions.ts";

const FILLER = Array.from({ length: 14 }, (_, i) => `<p>Nobody hears chime ${i}.</p>`).join("");
const TEXT = `<p>The first bell rings.</p>${FILLER}<p>The last bell rings.</p>`;

/** Ash has two notes, far from each other, and Rose one. Snow has none. */
function withNotes(): Story {
  const story = example();
  const scenes = story.scenes.map((scene) => ({ ...scene, text: TEXT }));
  const notes = [
    ["sash", "first bell", "Which bell?"],
    ["sash", "last bell", "How loud?"],
    ["srose", "first bell", "The same bell again"],
  ] as const;
  return notes.reduce<Story>(
    (now, [scene, words, text]) => {
      const before = now.scenes.find(({ id }) => id === scene)?.text ?? "";
      const highlighted = (id: string) =>
        before.replace(words, `<mark data-n="${id}">${words}</mark>`);
      const { story: noted, thing } = done(addNote(now, scene, "text", { words, highlighted }));
      return done(editIdea(noted, thing.id, { text: `<p>${text}</p>` })).story;
    },
    { ...story, scenes },
  );
}

const panel = (page: Page) => page.getByRole("region", { name: "Margin notes", exact: true });
const notesOn = (page: Page, scene: string) =>
  page.getByRole("list", { name: `Notes on ${scene}`, exact: true });
const float = (page: Page) => button(page, "Float margin notes");
const note = (page: Page, passage: string) =>
  page.getByRole("textbox", { name: `Note on “${passage}”`, exact: true });

async function open(page: Page) {
  await openScenes(page, withNotes());
  await view(page, "Text").click();
  await expect(notesOn(page, "Ash").getByRole("listitem").first()).toBeVisible();
}

test("all notes float as one list in the order of the story, and go back to the margin", async ({
  page,
}) => {
  await open(page);
  await float(page).press("Enter");
  await expect(panel(page)).toBeFocused();
  await expect(panel(page).getByRole("heading", { level: 3 })).toHaveText(["Ash", "Rose"]);
  await expect(panel(page).getByRole("listitem")).toContainText([
    "Which bell?",
    "How loud?",
    "The same bell again",
  ]);
  // Each note is there once.
  await expect(page.getByRole("article").getByRole("list", { name: /^Notes on/ })).toHaveCount(0);
  await expectAccessible(page);

  const ways = [
    () => panel(page).getByRole("button", { name: "Return to margin" }).press("Enter"),
    () => button(page, "Close Margin notes").click(),
    () => page.keyboard.press("Escape"),
    () => button(page, "Return notes to margin").press("Enter"),
  ];
  for (const way of ways) {
    await way();
    await expect(panel(page)).toHaveCount(0);
    await expect(float(page)).toBeFocused();
    await expect(page.getByRole("article").getByRole("list", { name: /^Notes on/ })).toHaveCount(2);
    await float(page).click();
    await expect(panel(page)).toBeFocused();
  }
});

test("a note in the floating list is the one of the margin, and the text stays where it is", async ({
  page,
}) => {
  await open(page);
  const line = page.getByText("Nobody hears chime 6.").first();
  await line.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.evaluate(() => window.scrollBy(0, -60));
  await expect(float(page)).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  const top = async () => Math.round((await line.boundingBox())?.y ?? NaN);
  const before = await top();
  await float(page).click();
  await expect(panel(page)).toBeFocused();
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);

  // A note that isn't in sight in the text is opened, written in and closed.
  await panel(page)
    .getByRole("button", { name: /^Note 2 on/ })
    .press("Enter");
  await expect(note(page, "last bell")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Louder");
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(panel(page).getByRole("button", { name: /^Note 2 on/ })).toBeFocused();
  await expect(panel(page)).toContainText("Louder");

  await panel(page).getByRole("button", { name: "Return to margin" }).click();
  await expect(panel(page)).toHaveCount(0);
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);
  await expect(notesOn(page, "Ash")).toContainText("Louder");
  // The window is nothing that Undo knows.
  await chooseInMenu(page, "Undo");
  await expect(notesOn(page, "Ash")).toContainText("How loud?");
});

test("a highlight opens its note in the list, which leads back to the passage", async ({
  page,
}) => {
  await open(page);
  await float(page).click();
  const size = page.getByRole("button", { name: "Size of Margin notes" });
  for (let i = 0; i < 12; i++) await size.press("ArrowUp");
  await page.getByRole("heading", { name: "Rose" }).first().scrollIntoViewIfNeeded();
  await page.locator("[data-reads='srose'] [data-note]").first().click();
  const field = panel(page).getByRole("textbox", { name: "Note on “first bell”" });
  await expect(field).toBeInViewport();
  await panel(page)
    .getByRole("button", { name: /^Go to passage/ })
    .press("Enter");
  await expect(page.getByRole("textbox", { name: "Main text of Rose", exact: true })).toBeFocused();
  await expect(field).toBeVisible();

  // A new one comes into the list too.
  await page.getByRole("textbox", { name: "Main text of Rose", exact: true }).press("ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await page.getByRole("button", { name: "+ Add note" }).press("Enter");
  await expect(panel(page).getByRole("textbox", { name: /^Note on/ })).toBeFocused();
  await expect(notesOn(page, "Rose").getByRole("listitem")).toHaveCount(2);
});

test("in a page without a margin an open note returns with the focus and the caret", async ({
  page,
}) => {
  await open(page);
  await float(page).click();
  await panel(page)
    .getByRole("button", { name: /^Note 1 on/ })
    .first()
    .press("Enter");
  await expect(note(page, "first bell")).toBeFocused();
  await page.keyboard.press(process.platform === "darwin" ? "Meta+ArrowRight" : "End");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("old ");

  await page.setViewportSize({ width: 700, height: 720 });
  await expect(panel(page)).toHaveCount(0);
  await expect(float(page)).toHaveCount(0);
  await expect(note(page, "first bell")).toBeFocused();
  await page.keyboard.type("big ");
  await expect(note(page, "first bell")).toHaveText("Which old big bell?");
  await expectAccessible(page);

  // It doesn't float again by itself.
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(float(page)).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
  await expect(note(page, "first bell")).toHaveText("Which old big bell?");
});

test("the list goes with the notes that are hidden, and they come back in the margin", async ({
  page,
}) => {
  await open(page);
  await float(page).click();
  await chooseInText(page, "Show margin notes");
  await expect(panel(page)).toHaveCount(0);
  await expect(float(page)).toHaveCount(0);
  await chooseInText(page, "Show margin notes");
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByRole("article").getByRole("list", { name: /^Notes on/ })).toHaveCount(2);

  // Another view has no margin, and the list doesn't stay over it.
  await float(page).click();
  await view(page, "Scenes").click();
  await expect(panel(page)).toHaveCount(0);
});
