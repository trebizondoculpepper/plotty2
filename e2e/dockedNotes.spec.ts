import { expect, test, type Page } from "@playwright/test";
import { editIdea } from "../src/model/ideas.ts";
import { addNote, type PassageField } from "../src/model/passages.ts";
import type { Story } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import {
  asideOptions,
  chooseIn,
  expectOn,
  expectOptions,
  inspectorNamed,
  toMargin,
} from "./inspector.ts";
import { expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";
import { chooseInText, placeNotes, textGear } from "./textOptions.ts";

const FILLER = Array.from({ length: 14 }, (_, i) => `<p>Nobody hears chime ${i}.</p>`).join("");
const TEXT = `<p>The first bell rings.</p>${FILLER}<p>The last bell rings.</p>`;

/** Ash has a note on its précis and two on its text, and Rose has one. Snow has none. */
function withNotes(): Story {
  const story = example();
  const scenes = story.scenes.map((scene) => ({ ...scene, text: TEXT, precis: "<p>A dawn.</p>" }));
  const notes: readonly (readonly [string, PassageField, string, string])[] = [
    ["sash", "precis", "dawn", "How early?"],
    ["sash", "text", "first bell", "Which bell?"],
    ["sash", "text", "last bell", "How loud?"],
    ["srose", "text", "first bell", "The same bell again"],
  ];
  return notes.reduce<Story>(
    (now, [scene, field, words, text]) => {
      const before = now.scenes.find(({ id }) => id === scene)?.[field] ?? "";
      const highlighted = (id: string) =>
        before.replace(words, `<mark data-n="${id}">${words}</mark>`);
      const { story: noted, thing } = done(addNote(now, scene, field, { words, highlighted }));
      return done(editIdea(noted, thing.id, { text: `<p>${text}</p>` })).story;
    },
    { ...story, scenes },
  );
}

const panel = (page: Page) => inspectorNamed(page, /^Margin notes/);
const own = (page: Page) => inspectorNamed(page, "Margin note 3 on “last bell”, Ash");
const closed = (page: Page, number: number) =>
  page.getByRole("button", { name: new RegExp(`^Note ${number} on [^,]*:`) }).first();
const elsewhere = (page: Page) =>
  page.getByRole("button", { name: /^Note 3 on .*Open elsewhere$/ });
const field = (page: Page, passage: string) =>
  page.getByRole("textbox", { name: `Note on “${passage}”`, exact: true });
const mainText = (page: Page, scene = "Ash") =>
  page.getByRole("textbox", { name: `Main text of ${scene}`, exact: true });
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });

async function open(page: Page) {
  await page.setViewportSize({ width: 1500, height: 900 });
  await openScenes(page, withNotes());
  await view(page, "Text").click();
  await expect(closed(page, 1)).toBeVisible();
}

async function detachLast(page: Page) {
  await closed(page, 3).press("Enter");
  await button(page, "Detach note on “last bell”").press("Enter");
  await expect(own(page).getByRole("textbox")).toBeFocused();
}

test("a note and the list dock with the keys, and the text stays where it is", async ({ page }) => {
  await open(page);
  await detachLast(page);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Louder");
  const line = page.getByText("Nobody hears chime 9.").first();
  await line.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const top = async () => Math.round((await line.boundingBox())?.y ?? NaN);
  const before = await top();

  const options = asideOptions(own(page));
  await expectOptions(options, [
    "Dock left",
    "Dock right",
    "Float",
    "In margin",
    "Keep across tabs",
    "Collapse",
  ]);
  for (const side of ["left", "right"]) {
    await chooseIn(options, `Dock ${side}`);
    await expect(options).toBeFocused();
    await expect(page.locator(`[data-inspector][data-dock="${side}"]`)).toBeVisible();
    await expect.poll(async () => Math.abs((await top()) - before)).toBeLessThanOrEqual(2);
    await expect(field(page, "last bell")).toHaveText("Louder");
  }
  await expectAccessible(page);

  // The list beside it, in the other dock.
  await placeNotes(page, "Floating");
  await chooseIn(asideOptions(panel(page)), "Dock left", "click");
  await expect(own(page)).toBeVisible();
  await expect(panel(page).getByRole("listitem")).toHaveCount(4);
  await expectAccessible(page);
  await chooseIn(asideOptions(panel(page)), "Collapse");
  await expect(panel(page).getByRole("listitem")).toHaveCount(0);
  // A highlight brings it back.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("[data-reads='sash'] [data-draft] [data-note]").first().click();
  await expect(panel(page).getByRole("textbox", { name: /first bell/ })).toBeVisible();

  await toMargin(own(page));
  await expect(closed(page, 3)).toBeFocused();
  await toMargin(panel(page));
  await expect(textGear(page)).toBeFocused();
  await expect(field(page, "first bell")).toBeVisible();
  await expect(closed(page, 3)).toContainText("Louder");
});

test("a note that is kept is written in elsewhere, and leads back to its words", async ({
  page,
}) => {
  await open(page);
  await detachLast(page);
  await chooseIn(asideOptions(own(page)), "Keep across tabs");
  await chooseIn(asideOptions(own(page)), "Dock left");
  await view(page, "Scenes").click();
  await expect(own(page)).toBeVisible();

  // It follows no scene, and takes no place from the one Inspector.
  await row(page, "Rose").press("Enter");
  await expect(inspectorNamed(page, /^Scene Inspector: .* — Rose$/)).toBeVisible();
  await expect(own(page)).toBeVisible();
  await expectAccessible(page);
  await field(page, "last bell").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("From afar");

  await own(page)
    .getByRole("button", { name: /^Go to passage/ })
    .press("Enter");
  await expect(view(page, "Text")).toHaveAttribute("aria-selected", "true");
  await expect(mainText(page)).toBeFocused();
  await expect(page.locator("[data-reads='sash'] [data-note]").last()).toBeInViewport();
  await expect(elsewhere(page)).toBeVisible();

  // Another view, from which it goes back.
  await view(page, "Scenes").click();
  await own(page)
    .getByRole("button", { name: /^Close/ })
    .click();
  await expect(own(page)).toHaveCount(0);
  await expect(page.locator(":focus")).toHaveCount(1);
  await view(page, "Text").click();
  await expect(closed(page, 3)).toContainText("From afar");

  // Without that it is back in the margin as soon as another view opens.
  await detachLast(page);
  await view(page, "Scenes").click();
  await expect(own(page)).toHaveCount(0);
  await view(page, "Text").click();
  await expect(elsewhere(page)).toHaveCount(0);
});

test("the list that is kept has the notes that Text had, and can be written in", async ({
  page,
}) => {
  await open(page);
  await placeNotes(page, "Floating");
  await chooseIn(asideOptions(panel(page)), "Keep across tabs");
  await view(page, "Ideas").click();
  await expect(panel(page).getByRole("heading", { level: 3 })).toHaveText(["Ash", "Rose"]);
  await expect(panel(page).getByRole("listitem")).toHaveCount(4);
  await closed(page, 2).press("Enter");
  await expect(field(page, "first bell")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("This one");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(closed(page, 2)).toBeFocused();

  await view(page, "Text").click();
  await expect(panel(page)).toContainText("This one");
  await expect(panel(page).getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("article").getByRole("list", { name: /^Notes on/ })).toHaveCount(0);
  await placeNotes(page, "In margin");
  await expect(panel(page)).toHaveCount(0);
  await expect(closed(page, 2)).toContainText("This one");
});

test("the list follows the selected scene, and stays with it when that ends", async ({ page }) => {
  await open(page);
  await mainText(page).click();
  await placeNotes(page, "Floating");
  const options = asideOptions(panel(page));
  await chooseIn(options, "Keep across tabs");
  await chooseIn(options, "Follow selection");
  await expect(options).toBeFocused();
  await expect(panel(page).getByRole("heading", { level: 3 })).toHaveText(["Ash"]);
  // The one on the précis is among them.
  await expect(panel(page).getByRole("listitem")).toHaveCount(3);
  await expectAccessible(page);

  await mainText(page, "Rose").click();
  await expect(panel(page).getByRole("listitem")).toContainText(["The same bell again"]);
  await expect(mainText(page, "Rose")).toBeFocused();
  // Also when it is selected while the notes are hidden.
  await chooseInText(page, "Show margin notes");
  await expect(panel(page)).toHaveCount(0);
  await mainText(page, "Snow").click();
  await chooseInText(page, "Show margin notes");
  await expect(panel(page)).toContainText("No notes on this scene.");

  await view(page, "Scenes").click();
  await row(page, "Ash").click();
  await expect(panel(page).getByRole("listitem")).toHaveCount(3);
  await chooseIn(options, "Follow selection");
  await expectOn(options, "Follow selection", false);
  await row(page, "Rose").click();
  await expect(panel(page).getByRole("heading", { level: 3 })).toHaveText(["Ash"]);

  await button(page, "Show all notes").press("Enter");
  await expect(panel(page).getByRole("listitem")).toHaveCount(4);
  await expect(panel(page)).toBeFocused();
  await expectCan(page, "Undo", false);
});

test("without its passage a note says why it can’t go back into the margin", async ({ page }) => {
  await open(page);
  await detachLast(page);
  await mainText(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Silence.");
  const gone = inspectorNamed(page, "Margin note on “last bell”, Ash");
  await expect(gone).toBeVisible();
  await asideOptions(gone).press("Enter");
  const item = page.getByRole("menuitemradio", { name: /^In margin/ });
  await expect(item).toHaveAttribute("aria-disabled", "true");
  await expect(item).toContainText("Its passage is gone");
  await expectAccessible(page, ["landmark-one-main", "page-has-heading-one"]);
  await item.press("Enter");
  await expect(gone).toBeVisible();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("in a small window what is kept is at the bottom, and the rest in the text", async ({
    page,
  }) => {
    await open(page);
    await placeNotes(page, "Floating", "tap");
    await closed(page, 3).tap();
    await button(page, "Detach note on “last bell”").tap();
    await chooseIn(asideOptions(own(page)), "Dock right", "tap");
    await chooseIn(asideOptions(own(page)), "Keep across tabs", "tap");
    await page.setViewportSize({ width: 320, height: 720 });
    await expect(panel(page)).toHaveCount(0);
    await expect(own(page)).toBeVisible();
    await expect(page.locator("[data-inspector][data-dock='bottom']")).toHaveCount(1);
    await expectOptions(asideOptions(own(page)), ["In margin", "Keep across tabs", "Collapse"]);
    await expectAccessible(page);
    await chooseIn(asideOptions(own(page)), "In margin", "tap");
    await expect(own(page)).toHaveCount(0);
    await expect(closed(page, 3)).toBeFocused();
  });
});
