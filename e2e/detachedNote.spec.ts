import { expect, test, type Page } from "@playwright/test";
import { editIdea } from "../src/model/ideas.ts";
import { addNote } from "../src/model/passages.ts";
import type { Story } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { chooseChapters } from "./chapterBar.ts";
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

const notesOn = (page: Page, scene: string) =>
  page.getByRole("list", { name: `Notes on ${scene}`, exact: true });
const note = (page: Page, passage: string) =>
  page.getByRole("textbox", { name: `Note on “${passage}”`, exact: true });

async function open(page: Page) {
  await openScenes(page, withNotes());
  await view(page, "Text").click();
  await expect(notesOn(page, "Ash").getByRole("listitem").first()).toBeVisible();
}

const windowOf = (page: Page, number: number, passage: string, scene = "Ash") =>
  page.getByRole("region", {
    name: `Margin note ${number} on “${passage}”, ${scene}`,
    exact: true,
  });
const placeholder = (page: Page, number: number) =>
  page.getByRole("button", { name: new RegExp(`^Note ${number} on .*Open elsewhere$`) });
const closed = (page: Page, number: number) =>
  notesOn(page, "Ash").getByRole("button", { name: new RegExp(`^Note ${number} on .*: `) });
const MAIN = { name: "Main text of Ash", exact: true } as const;

async function detach(page: Page, number: number, passage: string) {
  await closed(page, number).press("Enter");
  await button(page, `Detach note on “${passage}”`).press("Enter");
  await expect(windowOf(page, number, passage).getByRole("textbox")).toBeFocused();
}

test("one note has a window of its own, with a button in its place that leads there", async ({
  page,
}) => {
  await open(page);
  await detach(page, 1, "first bell");
  const own = windowOf(page, 1, "first bell");
  await expect(note(page, "first bell")).toHaveCount(1);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("A church bell?");
  await expectAccessible(page);

  // The author writes on elsewhere, and comes back.
  await page.getByRole("textbox", MAIN).click();
  await placeholder(page, 1).press("Enter");
  await expect(own.getByRole("textbox")).toBeFocused();
  await expect(note(page, "first bell")).toHaveCount(1);

  const ways = [
    () => own.getByRole("button", { name: /^Return to margin/ }).press("Enter"),
    () => own.getByRole("button", { name: /^Close/ }).click(),
    () => page.keyboard.press("Escape"),
  ];
  for (const way of ways) {
    await way();
    await expect(own).toHaveCount(0);
    await expect(placeholder(page, 1)).toHaveCount(0);
    await expect(closed(page, 1)).toBeFocused();
    await expect(closed(page, 1)).toContainText("A church bell?");
    await detach(page, 1, "first bell");
  }
  // Undo knows the words and not the window.
  await own.getByRole("button", { name: /^Return to margin/ }).click();
  await chooseInMenu(page, "Undo");
  await expect(closed(page, 1)).toContainText("Which bell?");
});

test("several notes have windows, also from the floating list, where they return to", async ({
  page,
}) => {
  await open(page);
  await button(page, "Float margin notes").click();
  await detach(page, 1, "first bell");
  await detach(page, 2, "last bell");
  await expect(windowOf(page, 1, "first bell")).toBeVisible();
  const list = page.getByRole("region", { name: "Margin notes", exact: true });
  await expect(list.getByText("Open elsewhere")).toHaveCount(2);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(windowOf(page, 2, "last bell")).toHaveCount(0);
  await expect(list.getByRole("button", { name: /^Note 2 on/ })).toBeFocused();
  await expect(windowOf(page, 1, "first bell")).toBeVisible();

  // The passage of the one that is left.
  await windowOf(page, 1, "first bell")
    .getByRole("button", { name: /^Go to passage/ })
    .press("Enter");
  await expect(page.getByRole("textbox", MAIN)).toBeFocused();
  await expect(windowOf(page, 1, "first bell")).toBeVisible();
});

test("its highlight, and its passage from far away, work while the note has a window", async ({
  page,
}) => {
  await open(page);
  await detach(page, 2, "last bell");
  const own = windowOf(page, 2, "last bell");
  await page.locator("[data-reads='sash'] [data-note]").last().click();
  await own.getByRole("button", { name: /^Return to margin/ }).press("Enter");
  await expect(closed(page, 2)).toBeFocused();

  await detach(page, 2, "last bell");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByRole("textbox", MAIN)).not.toBeInViewport();
  // By now a text without an editor would have given its one up.
  await page.waitForFunction(
    () => document.querySelectorAll("[data-reads='srose'] .ProseMirror").length > 0,
  );
  await own.getByRole("button", { name: /^Go to passage/ }).press("Enter");
  await expect(page.getByRole("textbox", MAIN)).toBeFocused();
  await expect(page.locator("[data-reads='sash'] [data-note]").last()).toBeInViewport();
  await page.keyboard.type("Hear: ");
  await expect(page.getByRole("textbox", MAIN)).toContainText(/The (Hear: last|last Hear: ?)/);
});

test("with the précis hidden its passage opens in the Scene Inspector", async ({ page }) => {
  const story = example();
  const scenes = story.scenes.map((scene) =>
    scene.id === "sash" ? { ...scene, precis: "<p>A bell wakes Ash.</p>" } : scene,
  );
  const words = "bell";
  const highlighted = (id: string) => `<p>A <mark data-n="${id}">bell</mark> wakes Ash.</p>`;
  const now = { ...story, scenes };
  await openScenes(page, done(addNote(now, "sash", "precis", { words, highlighted })).story);
  await view(page, "Text").click();
  await closed(page, 1).press("Enter");
  await button(page, "Detach note on “bell”").press("Enter");
  await chooseInText(page, "Show précis");
  const own = windowOf(page, 1, "bell");
  await own.getByRole("button", { name: /^Go to passage/ }).press("Enter");
  const inspector = page.getByRole("region", { name: /^Scene Inspector/ });
  await expect(inspector.getByRole("textbox", { name: "Précis" })).toBeInViewport();
  await expect(inspector.locator("[data-note]")).toBeInViewport();
  await expect(inspector.locator(":focus")).toHaveCount(1);
});

test("with the notes hidden the window stays without a button in the text", async ({ page }) => {
  await open(page);
  await detach(page, 1, "first bell");
  await chooseInText(page, "Show margin notes");
  await expect(placeholder(page, 1)).toHaveCount(0);
  await expect(page.getByRole("list", { name: /^Notes on/ })).toHaveCount(0);
  const own = windowOf(page, 1, "first bell");
  await own.getByRole("textbox").focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Hidden");
  await own.getByRole("button", { name: /^Return to margin/ }).press("Enter");
  await expect(own).toHaveCount(0);
  await expect(page.locator("[data-reads='sash'] :focus")).toHaveCount(1);
  await expect(page.getByRole("list", { name: /^Notes on/ })).toHaveCount(0);
  await chooseInText(page, "Show margin notes");
  await expect(closed(page, 1)).toContainText("Hidden");
});

test("a deleted or resolved note closes its window, and Undo brings back the note alone", async ({
  page,
}) => {
  await open(page);
  for (const [action, said] of [
    ["Delete the note on “first bell”", "Note deleted."],
    ["Resolve the note on “first bell”", "Note resolved."],
  ] as const) {
    await detach(page, 1, "first bell");
    await button(page, action).press("Enter");
    await expect(page.getByText(said).first()).toBeAttached();
    await expect(windowOf(page, 1, "first bell")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Ash", exact: true }).first()).toBeFocused();
    await chooseInMenu(page, "Undo");
    await expect(closed(page, 1)).toContainText("Which bell?");
    await expect(page.getByRole("region", { name: /^Margin note/ })).toHaveCount(0);
  }
});

test("in a small window the note goes back below the text, with the focus", async ({ page }) => {
  await open(page);
  await detach(page, 1, "first bell");
  // A narrow page alone closes no window.
  await page.setViewportSize({ width: 800, height: 720 });
  await expect(placeholder(page, 1)).toBeVisible();
  await expect(windowOf(page, 1, "first bell")).toBeVisible();
  await expectAccessible(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(windowOf(page, 1, "first bell")).toHaveCount(0);
  await expect(note(page, "first bell")).toBeFocused();
  await expect(page.getByRole("button", { name: /^Detach note/ })).toHaveCount(0);
  await expectAccessible(page);

  // Another note that is written in meanwhile stays open.
  await page.setViewportSize({ width: 1280, height: 720 });
  await button(page, "Detach note on “first bell”").press("Enter");
  await closed(page, 2).press("Enter");
  await expect(note(page, "last bell")).toBeFocused();
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(windowOf(page, 1, "first bell")).toHaveCount(0);
  await expect(note(page, "last bell")).toBeFocused();

  // The window itself can have the focus too.
  await page.setViewportSize({ width: 1280, height: 720 });
  await closed(page, 1).press("Enter");
  await button(page, "Detach note on “first bell”").press("Enter");
  await windowOf(page, 1, "first bell")
    .getByRole("button", { name: /^Close/ })
    .focus();
  await page.setViewportSize({ width: 320, height: 720 });
  await expect(note(page, "first bell")).toBeFocused();
});

test("a note keeps its window when its scene isn’t shown any more", async ({ page }) => {
  await open(page);
  await detach(page, 1, "first bell");
  await page.getByRole("button", { name: /^Chapters: / }).click();
  await page.getByRole("checkbox", { name: /^Storm/ }).check();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Ash", exact: true })).toHaveCount(0);
  const own = windowOf(page, 1, "first bell");
  await own.getByRole("button", { name: /^Go to passage/ }).click();
  await expect(page.getByRole("region", { name: /^Scene Inspector/ })).toBeVisible();
  await own.getByRole("button", { name: /^Return to margin/ }).click();
  await expect(own).toHaveCount(0);
  await expect(button(page, "Contents")).toBeFocused();

  // The same when the note goes, and when the window gets too small for it.
  await page.getByRole("button", { name: /^Close Scene Inspector/ }).click();
  for (const end of ["gone", "small"]) {
    await chooseChapters(page, "Arrival");
    await detach(page, 1, "first bell");
    await chooseChapters(page, "Storm");
    await own.getByRole("button", { name: /^Delete the note/ }).focus();
    if (end === "gone") await page.keyboard.press("Enter");
    else await page.setViewportSize({ width: 320, height: 720 });
    await expect(own).toHaveCount(0);
    await expect(button(page, "Contents")).toBeFocused();
    if (end === "gone") await chooseInMenu(page, "Undo");
  }
});
