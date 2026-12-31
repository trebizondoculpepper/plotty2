import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid } from "./byName.ts";
import { inspectIdea } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { openAllNotes } from "./search.ts";

const DISEASE = "Blodgett’s disease causes purple spots";
const EARLY = "Dr Elizabeth Dowling is the leading specialist in Blodgett’s disease.";
const LATE = "Purple spots cover her hands.";
const LINK = "Link existing idea… to the selected words";

const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
const dialog = (page: Page) => page.getByRole("dialog");
const inspector = (page: Page, name: string) =>
  // With others in its dock it is one of the tabs there.
  (["region", "tabpanel"] as const)
    .map((role) => page.getByRole(role, { name: new RegExp(`^${name} Inspector`) }))
    .reduce((one, other) => one.or(other));
const passages = (page: Page) => inspector(page, "Idea").getByRole("region", { name: /^Passages/ });
const card = (page: Page) =>
  page.getByRole("region", { name: "Board" }).getByRole("button", { name: /disease|spots/i });

/** The specialist comes in the first act, and the illness in the third. */
function foreshadowed(): Story {
  const story = example();
  const idea: Idea = {
    ...{ id: "i1", text: DISEASE, type: "event", x: 0, y: 0, where: "board", reason: "" },
    ...{ color: null, drawing: "", tags: [], became: [], belongsTo: [], passages: [] },
  };
  return {
    ...story,
    scenes: story.scenes.map((scene) =>
      scene.id === "sash"
        ? { ...scene, text: `<p>${EARLY}</p>` }
        : scene.id === "srose"
          ? { ...scene, precis: `<p>${LATE}</p>` }
          : scene,
    ),
    ideas: [idea, { ...idea, id: "i2", text: "Another", x: 400 }],
  };
}

/** The idea is the note on a passage in each act. */
function linked(): Story {
  const story = foreshadowed();
  const [idea, other] = story.ideas;
  const marked = (id: string, words: string, text: string) =>
    `<p>${text.replace(words, `<mark data-n="${id}">${words}</mark>`)}</p>`;
  return {
    ...story,
    scenes: story.scenes.map((scene) =>
      scene.id === "sash"
        ? { ...scene, text: marked("i1", "specialist", EARLY) }
        : scene.id === "srose"
          ? { ...scene, precis: marked("p2", "Purple spots", LATE) }
          : scene,
    ),
    ideas: [
      {
        ...idea,
        passages: [
          { id: "i1", scene: "sash", words: "specialist" },
          { id: "p2", scene: "srose", words: "Purple spots" },
        ],
      },
      other,
    ],
  };
}

/** Selects words in a text, as dragging over them does. */
async function select(page: Page, field: string, words: string) {
  const box = page.getByRole("textbox", { name: field, exact: true });
  await box.focus();
  await expect(box).toBeFocused();
  // A field that gets the focus puts its selection back a moment later. No hand is faster.
  await page.clock.runFor(100);
  await box.evaluate((element, wanted) => {
    const all = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = all.nextNode(); node; node = all.nextNode()) {
      const at = node.textContent?.indexOf(wanted) ?? -1;
      if (at >= 0) getSelection()?.setBaseAndExtent(node, at, node, at + wanted.length);
    }
  }, words);
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe(words);
  await page.clock.runFor(100);
}

async function openScene(page: Page, name: string) {
  await view(page, "Scenes");
  await page.getByRole("row", { name, exact: true }).press("Enter");
  await expect(inspector(page, "Scene")).toBeVisible();
}

async function link(page: Page, words: string) {
  await button(page, LINK).first().press("Enter");
  await expect(dialog(page)).toHaveAccessibleName(`Link an idea to “${words}”`);
  await expect(dialog(page).getByRole("textbox", { name: "Find an idea" })).toBeFocused();
  await dialog(page).getByRole("radio", { name: DISEASE }).press("Space");
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveCount(0);
}

test("one idea is linked to a passage in the first act and one in the third", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await page.clock.install();
  await openScenes(page, foreshadowed());

  await openScene(page, "Rose");
  await button(page, LINK).first().press("Enter");
  await expectSaid(page, "Highlight some text first");
  await select(page, "Précis", "Purple spots");
  await link(page, "Purple spots");
  await expectSaid(page, `Idea “${DISEASE}” linked to “Purple spots”.`);
  await expect(page.getByRole("textbox", { name: "Note on “Purple spots”" })).toBeFocused();
  await page.clock.runFor(1000);

  // The same words again are linked already, and cancelling changes nothing.
  await select(page, "Précis", "Purple spots");
  await button(page, LINK).first().press("Enter");
  await expect(
    dialog(page).getByRole("radio", { name: `${DISEASE} · Linked already` }),
  ).toBeDisabled();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(button(page, LINK).first()).toBeFocused();

  await openScene(page, "Ash");
  await select(page, "Main text", "Dr Elizabeth Dowling");
  await button(page, LINK).last().press("Enter");
  await dialog(page).getByRole("radio", { name: DISEASE }).press("Space");
  await page.keyboard.press("Enter");
  const early = page.getByRole("textbox", { name: "Note on “Dr Elizabeth Dowling”" });
  await expect(early).toBeFocused();
  await expect(inspector(page, "Scene").getByText("This note is on 2 passages.")).toBeVisible();
  await page.clock.runFor(1000);
  // The words are the same wherever they are changed.
  await early.fill("Purple spots are the first sign");
  await page.keyboard.press("Tab");
  await page.clock.runFor(1000);
  await expectAccessible(page);

  await view(page, "Ideas");
  await expect(card(page)).toHaveCount(1);
  await inspectIdea(page, card(page));
  const quotes = passages(page).getByRole("listitem");
  await expect(quotes).toHaveCount(2);
  await expect(quotes.first()).toContainText("“Dr Elizabeth Dowling”");
  await expect(quotes.first()).toContainText("Ash, note 1");
  await expect(quotes.last()).toContainText("“Purple spots”");
  await expectAccessible(page);
  if (process.env.PICS) await page.screenshot({ path: `${process.env.PICS}/728-inspector.png` });

  await expectAutosaved(page);
  await page.reload();
  await view(page, "Ideas");
  await inspectIdea(page, card(page));
  await expect(quotes).toHaveCount(2);
  // Each leads to its own place.
  await quotes.last().getByRole("button", { name: "¶ Rose, note 1" }).press("Enter");
  await expect(inspector(page, "Scene")).toHaveAccessibleName(/Rose/);
  await expect(page.getByRole("textbox", { name: "Note on “Purple spots”" })).toHaveValue(
    "Purple spots are the first sign",
  );
});

test("a passage can go or be unlinked, and the idea and the others stay", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await page.clock.install();
  await openScenes(page, linked());
  await openScene(page, "Rose");
  await page.getByRole("textbox", { name: "Précis", exact: true }).fill("She is ill.");
  await page.clock.runFor(1000);
  await view(page, "Ideas");
  await inspectIdea(page, card(page));
  const quotes = passages(page).getByRole("listitem");
  await expect(quotes.last()).toContainText("“Purple spots” · Passage unavailable");
  // The other one can still be reached, and this one too, to give it other words.
  await expect(quotes.first().getByRole("button", { name: "¶ Ash, note 1" })).toBeEnabled();
  await expect(quotes.last().getByRole("button", { name: "¶ Rose" })).toBeEnabled();

  await button(page, "Unlink “specialist”").press("Enter");
  await expect(quotes).toHaveCount(1);
  await expectSaid(page, "“specialist” is unlinked. The idea stays.");
  await expect(quotes.getByRole("button", { name: "¶ Rose" })).toBeFocused();
  await page.clock.runFor(1000);
  await button(page, "Unlink “Purple spots”").press("Enter");
  await expect(passages(page)).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Words" })).toBeFocused();
  await page.clock.runFor(1000);
  await button(page, "Menu").press("ControlOrMeta+z");
  await expect(quotes).toHaveCount(1);
  await button(page, "Menu").press("ControlOrMeta+z");
  await expect(quotes).toHaveCount(2);

  // From the note the same is one step too.
  await quotes.first().getByRole("button", { name: "¶ Ash, note 1" }).press("Enter");
  await button(page, "Notes (1)").press("Enter");
  await button(page, "Unlink the note from “specialist”").press("Enter");
  await expectSaid(page, "Passage unlinked. The idea stays in Ideas.");
  await expect(page.getByRole("textbox", { name: "Main text", exact: true })).toHaveText(EARLY);
});

test("in All notes it has a row for each passage, and resolving it once takes both away", async ({
  page,
}) => {
  const story = linked();
  const [idea, other] = story.ideas;
  const third = { ...other, passages: [{ id: "i2", scene: "sfog", words: "gone" }] };
  await openScenes(page, { ...story, ideas: [idea, third] });
  await openAllNotes(page);
  const rows = dialog(page).getByRole("list", { name: "Notes" }).getByRole("listitem");
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText("“specialist”");
  await expect(rows.nth(1)).toContainText("“Purple spots”");
  await button(page, "Resolve the note on “specialist”").press("Enter");
  await expect(rows).toHaveCount(1);
  await expect(rows.getByRole("button").first()).toBeFocused();
});

test("in Text the new note opens in the margin, and cancelling goes back to the text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await page.clock.install();
  await openScenes(page, foreshadowed());
  await view(page, "Text");
  await select(page, "Main text of Ash", "Dr Elizabeth Dowling");
  await button(page, LINK).press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "Main text of Ash" })).toBeFocused();
  await select(page, "Main text of Ash", "Dr Elizabeth Dowling");
  await link(page, "Dr Elizabeth Dowling");
  await expect(page.getByRole("textbox", { name: "Note on “Dr Elizabeth Dowling”" })).toBeFocused();
  await expectAccessible(page);
});

test.describe("in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("a passage is linked, read and unlinked with taps", async ({ page }) => {
    await page.clock.install();
    await openScenes(page, foreshadowed());
    await openScene(page, "Rose");
    await page.setViewportSize({ width: 320, height: 640 });
    await select(page, "Précis", "Purple spots");
    await button(page, LINK).first().tap();
    await dialog(page).getByRole("radio", { name: DISEASE }).tap();
    await dialog(page).getByRole("button", { name: "Link", exact: true }).tap();
    const unlink = button(page, "Unlink the note from “Purple spots”");
    await unlink.scrollIntoViewIfNeeded();
    await expect(unlink).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await expectAccessible(page);
    if (process.env.PICS) await page.screenshot({ path: `${process.env.PICS}/728-320.png` });
    await unlink.tap();
    await expectSaid(page, "Passage unlinked. The idea stays in Ideas.");
  });
});
