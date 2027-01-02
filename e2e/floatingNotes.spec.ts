import { expect, test, type Page } from "@playwright/test";
import { editIdea } from "../src/model/ideas.ts";
import { addNote } from "../src/model/passages.ts";
import type { Story } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { asideOptions, chooseIn, inspectorNamed, toMargin } from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";
import { chooseInText, notesPosition, placeNotes, textGear } from "./textOptions.ts";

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
/** Also when it has the name of its scene. */
const ownPanel = (page: Page) => inspectorNamed(page, /^Margin notes/);
const notesOn = (page: Page, scene: string) =>
  page.getByRole("list", { name: `Notes on ${scene}`, exact: true });
const mainText = (page: Page, scene: string) =>
  page.getByRole("textbox", { name: `Main text of ${scene}`, exact: true });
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
  await placeNotes(page, "Floating");
  await expect(panel(page)).toBeVisible();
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
    () => toMargin(panel(page)),
    () => button(page, "Close Margin notes").click(),
    () => page.keyboard.press("Escape"),
    () => placeNotes(page, "In margin"),
  ];
  for (const way of ways) {
    await way();
    await expect(panel(page)).toHaveCount(0);
    await expect(textGear(page)).toBeFocused();
    await expect(page.getByRole("article").getByRole("list", { name: /^Notes on/ })).toHaveCount(2);
    await placeNotes(page, "Floating");
    await expect(panel(page)).toBeVisible();
  }
});

test("a note in the floating list is the one of the margin, and the text stays where it is", async ({
  page,
}) => {
  await open(page);
  const line = page.getByText("Nobody hears chime 6.").first();
  await line.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await page.evaluate(() => window.scrollBy(0, -60));
  await expect(textGear(page)).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  const top = async () => Math.round((await line.boundingBox())?.y ?? NaN);
  const before = await top();
  await placeNotes(page, "Floating");
  await expect(panel(page)).toBeVisible();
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

  await toMargin(panel(page));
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
  await placeNotes(page, "Floating");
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
  await placeNotes(page, "Floating");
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
  await expect(note(page, "first bell")).toBeFocused();
  await page.keyboard.type("big ");
  await expect(note(page, "first bell")).toHaveText("Which old big bell?");
  await expectAccessible(page);

  await textGear(page).press("Enter");
  await expect(notesPosition(page)).toBeDisabled();
  await expect(notesPosition(page)).toHaveValue("float");
  await expect(notesPosition(page)).toHaveAccessibleDescription("This window is too small for it.");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await note(page, "first bell").focus();

  // With room again the list is where the author put it, and the note goes along.
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).getByRole("textbox")).toBeFocused();
  await expect(note(page, "first bell")).toHaveText("Which old big bell?");
});

for (const [what, prepare] of [
  ["is collapsed", (page: Page) => chooseIn(asideOptions(ownPanel(page)), "Collapse")],
  [
    "stays with another scene",
    async (page: Page) => {
      await mainText(page, "Rose").click();
      await chooseIn(asideOptions(ownPanel(page)), "Follow selection");
      await chooseIn(asideOptions(ownPanel(page)), "Follow selection");
    },
  ],
] as const)
  test(`a list that ${what} waits until the note in the margin is closed`, async ({ page }) => {
    await open(page);
    await placeNotes(page, "Floating");
    await prepare(page);
    await page.setViewportSize({ width: 700, height: 720 });
    await expect(ownPanel(page)).toHaveCount(0);
    await notesOn(page, "Ash")
      .getByRole("button", { name: /^Note 1 on/ })
      .press("Enter");
    await expect(note(page, "first bell")).toBeFocused();
    await page.keyboard.type("Now: ");

    await page.setViewportSize({ width: 1280, height: 720 });
    await textGear(page).press("Enter");
    await expect(notesPosition(page)).toBeEnabled();
    await page.keyboard.press("Escape");
    await expect(ownPanel(page)).toHaveCount(0);
    await note(page, "first bell").focus();
    await page.keyboard.type("so. ");
    await expect(note(page, "first bell")).toContainText("Now: ");
    await page.keyboard.press("Escape");
    await expect(ownPanel(page)).toBeVisible();

    // Chosen by hand it doesn't wait, and one that was put back stays away.
    await placeNotes(page, "In margin");
    await expect(ownPanel(page)).toHaveCount(0);
  });

test("the list goes with the notes that are hidden, and comes back to its place with them", async ({
  page,
}) => {
  await open(page);
  await placeNotes(page, "Floating");
  for (const [name, why] of [
    ["Show margin notes", "The notes are hidden."],
    ["Prose only", "Prose only hides the notes."],
  ] as const) {
    await chooseInText(page, name);
    await expect(panel(page)).toHaveCount(0);
    await textGear(page).press("Enter");
    await expect(notesPosition(page)).toBeDisabled();
    await expect(notesPosition(page)).toHaveValue("float");
    await expect(notesPosition(page)).toHaveAccessibleDescription(why);
    await page.keyboard.press("Escape");
    await chooseInText(page, name);
    await expect(panel(page).getByRole("listitem")).toHaveCount(3);
    await expect(textGear(page)).toBeFocused();
  }

  // Another view has no margin, and the list doesn't stay over it. Text begins with one.
  await view(page, "Scenes").click();
  await expect(panel(page)).toHaveCount(0);
  await view(page, "Text").click();
  await expect(page.getByRole("article").getByRole("list", { name: /^Notes on/ })).toHaveCount(2);
});

test.describe("at 320 pixels", () => {
  const TOGGLES = ["Show margin notes", "Prose only"] as const;
  const inText = (page: Page) => page.getByRole("article").getByRole("list", { name: /^Notes on/ });

  test("a kept list comes back with the notes, and one that isn’t kept waits for room", async ({
    page,
  }) => {
    await open(page);
    await placeNotes(page, "Dock right");
    await chooseIn(asideOptions(panel(page)), "Keep across tabs");
    await page.setViewportSize({ width: 320, height: 800 });
    await expect(panel(page)).toBeVisible();
    for (const name of TOGGLES) {
      await chooseInText(page, name);
      await expect(panel(page)).toHaveCount(0);
      await chooseInText(page, name);
      await expect(panel(page).getByRole("listitem")).toHaveCount(3);
      await expect(textGear(page)).toBeFocused();
      await expect(inText(page)).toHaveCount(0);
    }
    await expectAccessible(page);

    await chooseIn(asideOptions(panel(page)), "Keep across tabs");
    await chooseInText(page, "Prose only");
    await chooseInText(page, "Prose only");
    await expect(inText(page)).toHaveCount(2);
    await expect(panel(page)).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(panel(page)).toBeVisible();
  });

  test("a kept list comes back collapsed, or with its one scene, as it was", async ({ page }) => {
    await open(page);
    await placeNotes(page, "Dock right");
    await chooseIn(asideOptions(panel(page)), "Keep across tabs");
    await mainText(page, "Rose").click();
    await chooseIn(asideOptions(panel(page)), "Follow selection");
    await page.setViewportSize({ width: 320, height: 800 });
    const ofRose = ownPanel(page).getByRole("list", { name: "Notes on Rose", exact: true });
    await expect(ofRose).toBeVisible();
    for (const name of TOGGLES) {
      await chooseInText(page, name);
      await expect(ownPanel(page)).toHaveCount(0);
      await chooseInText(page, name);
      await expect(ofRose).toBeVisible();
    }
    await chooseIn(asideOptions(ownPanel(page)), "Collapse");
    await expect(ofRose).toHaveCount(0);
    for (const name of TOGGLES) {
      await chooseInText(page, name);
      await expect(ownPanel(page)).toHaveCount(0);
      await chooseInText(page, name);
      await expect(ownPanel(page)).toBeVisible();
      await expect(ofRose).toHaveCount(0);
    }
  });

  test("a kept list that is collapsed waits until the open note is closed", async ({ page }) => {
    await openScenes(page, example());
    await view(page, "Text").click();
    await mainText(page, "Ash").click();
    await page.keyboard.type("The clock");
    const add = async () => {
      await mainText(page, "Ash").press("ControlOrMeta+a");
      await button(page, "+ Add note").press("Enter");
      await expect(note(page, "The clock")).toBeFocused();
    };
    // The note is a step of its own.
    await page.waitForTimeout(800);
    await add();
    await placeNotes(page, "Dock right");
    await chooseIn(asideOptions(panel(page)), "Keep across tabs");
    await chooseIn(asideOptions(panel(page)), "Collapse");
    await page.setViewportSize({ width: 320, height: 800 });
    await chooseInMenu(page, "Undo");
    await expect(ownPanel(page)).toHaveCount(0);

    await add();
    await page.keyboard.type("Which?");
    await expect(note(page, "The clock")).toHaveText("Which?");
    await expect(ownPanel(page)).toHaveCount(0);
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(ownPanel(page)).toBeVisible();
    await expect(inText(page)).toHaveCount(0);
  });
});

test("the position is chosen behind the gear, and says where the notes are", async ({ page }) => {
  await open(page);
  const bar = page.getByRole("button", { name: "Find and Replace" }).locator("..");
  await expect(bar.getByRole("button")).toHaveText(["Contents", "Find and Replace", ""]);

  const line = page.getByText("Nobody hears chime 6.").first();
  await line.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const top = async () => Math.round((await line.boundingBox())?.y ?? NaN);
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
  const before = await top();
  await textGear(page).press("Enter");
  const position = notesPosition(page);
  await expect(position).toHaveValue("margin");
  await position.focus();
  for (const where of ["Dock left", "Dock right", "Floating"]) {
    await position.selectOption(where);
    // Each choice counts at once, and more can be tried.
    await expect(position).toBeFocused();
    await expect(page.locator("[data-inspector]")).toContainText("Which bell?");
    await expect.poll(async () => Math.abs((await top()) - before)).toBeLessThanOrEqual(2);
  }
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(textGear(page)).toBeFocused();
  await expect(textGear(page)).toHaveAccessibleDescription(/Margin notes: On, floating\./);

  // The menu of the window does the same.
  await chooseIn(asideOptions(panel(page)), "Dock left");
  await expect(textGear(page)).toHaveAccessibleDescription(/Margin notes: On, dock left\./);

  // A note of its own stays where it is.
  await panel(page)
    .getByRole("button", { name: /^Note 1 on/ })
    .first()
    .press("Enter");
  await button(page, "Detach note on “first bell”").press("Enter");
  const own = page.getByRole("region", { name: /^Margin note 1 on/ });
  await placeNotes(page, "In margin");
  await expect(panel(page)).toHaveCount(0);
  await expect(own).toBeVisible();
});

test("without a note there is nothing to place, and the first one goes where they were", async ({
  page,
}) => {
  await openScenes(page, example());
  await view(page, "Text").click();
  await textGear(page).press("Enter");
  await expect(notesPosition(page)).toBeDisabled();
  await expect(notesPosition(page)).toHaveAccessibleDescription("The text has no notes yet.");
  await page.keyboard.press("Escape");

  const text = page.getByRole("textbox", { name: "Main text of Ash", exact: true });
  const add = async () => {
    await text.press("ControlOrMeta+a");
    await button(page, "+ Add note").press("Enter");
  };
  await text.click();
  await page.keyboard.type("The clock");
  await add();
  await expect(note(page, "The clock")).toBeFocused();
  await placeNotes(page, "Floating");
  await expect(panel(page).getByRole("textbox")).toBeVisible();
  await panel(page)
    .getByRole("button", { name: /^Unlink/ })
    .click();
  await expect(panel(page)).toHaveCount(0);
  await add();
  await expect(panel(page).getByRole("textbox")).toBeFocused();
  await page.keyboard.type("Which?");
  await expect(note(page, "The clock")).toHaveText("Which?");
});
