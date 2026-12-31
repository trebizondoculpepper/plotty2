import { expect, test, type Page } from "@playwright/test";
import { linkIdeas } from "../src/model/ideaLinks.ts";
import { addIdea, resolveIdeas, tagIdea } from "../src/model/ideas.ts";
import { addNote } from "../src/model/passages.ts";
import { newStory, type Story } from "../src/model/story.ts";
import { addTag } from "../src/model/tags.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button } from "./byName.ts";
import { chooseInMenu, openKept } from "./open.ts";
import { openAllNotes } from "./search.ts";

const book = (page: Page) => page.getByRole("article", { name: "The story" });
const margin = (page: Page) => book(page).getByRole("list", { name: "Notes on The flight" });
const highlights = (page: Page) => book(page).locator("[data-note]");
const main = (page: Page) => book(page).getByRole("textbox", { name: "Main text of The flight" });
const board = (page: Page) => page.getByRole("region", { name: "Board" });
const lines = (page: Page) => board(page).locator(".react-flow__edge");
const card = (page: Page) => board(page).getByRole("button", { name: /^Who hears it\?/ });
const resolved = (page: Page) => page.getByRole("region", { name: "Resolved" });
const list = (page: Page) => page.getByRole("dialog", { name: /^All notes/ });
const rows = (page: Page) => list(page).getByRole("listitem");
const show = (page: Page) => list(page).getByRole("combobox", { name: "Show" });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();

/** Two notes on one text. The first has a tag, and a link to an idea on the board. */
function example(): Story {
  const text = "<p>The clock struck twelve at the palace.</p>";
  const scene = {
    ...{ id: "flight", chapter: "ball", title: "The flight", prompt: "", precis: "", text },
    ...{ notes: "", tags: [], color: null, stamps: [], importance: 2 as const },
    ...{ target: null, angle: null },
  };
  const story: Story = {
    ...newStory("Cinder"),
    chapters: [{ id: "ball", title: "Ball", color: null, notes: "" }],
    scenes: [scene],
  };
  const on = (now: Story, words: string) =>
    done(
      addNote(now, "flight", "text", {
        words,
        highlighted: (id) =>
          now.scenes[0].text.replace(words, `<mark data-n="${id}">${words}</mark>`),
      }),
    );
  const clock = on(story, "clock");
  const { id } = clock.thing;
  const both = on(clock.story, "palace");
  const named: Story = {
    ...both.story,
    ideas: both.story.ideas.map((idea) =>
      idea.id === id ? { ...idea, text: "Who hears it?", color: "#bdf4e7" } : idea,
    ),
  };
  const slippers = done(addIdea(named, "Slippers"));
  const linked = done(linkIdeas(slippers.story, [id, slippers.thing.id], "wakes"));
  const time = done(addTag(linked.story, "Time"));
  return done(tagIdea(time.story, id, time.thing.id)).story;
}

async function open(page: Page, width = 1300) {
  await page.clock.install();
  await page.setViewportSize({ width, height: 800 });
  await openKept(page, example());
  await view(page, "Text");
  await expect(highlights(page)).toHaveText(["clock", "palace"]);
}

/** Opens the first note in the margin, and resolves it with the keys. */
async function resolveClock(page: Page) {
  await highlights(page).first().click();
  await button(page, "Resolve the note on “clock”").press("Enter");
  await expect(page.getByText("Note resolved. All notes can reopen it.")).toBeAttached();
}

test("a note resolved in the text leaves the board, and reopened in All notes it is back in both", async ({
  page,
}) => {
  await open(page);
  await resolveClock(page);
  await expect(main(page)).toBeFocused();
  await expect(highlights(page)).toHaveText(["palace"]);
  await expect(margin(page).getByRole("listitem")).toHaveCount(1);

  // Writing in the text keeps the place of the passage that doesn't show.
  await main(page)
    .locator("p")
    .click({ position: { x: 1, y: 8 } });
  await page.keyboard.type("Listen. ");
  await expect(main(page)).toContainText("Listen.");
  await page.clock.runFor(1000);

  await view(page, "Ideas");
  await expect(card(page)).toHaveCount(0);
  await expect(lines(page)).toHaveCount(0);
  await expect(resolved(page).getByRole("listitem")).toContainText("Who hears it?");
  await expect(resolved(page).getByRole("listitem")).toContainText("“clock”");
  await expectAccessible(page);

  await expectAutosaved(page);
  await page.reload();
  await view(page, "Text");
  await expect(highlights(page)).toHaveText(["palace"]);
  await openAllNotes(page);
  await expect(rows(page)).toHaveCount(1);
  await show(page).selectOption({ label: "Resolved (1)" });
  await expect(rows(page)).toContainText("Resolved");
  await expect(rows(page)).toContainText("Tag: Time");
  await expectAccessible(page);
  await button(page, "Reopen the note on “clock”").press("Enter");
  await expect(rows(page)).toHaveCount(0);
  await expect(list(page).getByText("No resolved notes.")).toBeVisible();
  await expect(show(page)).toBeFocused();
  await page.keyboard.press("Escape");

  await expect(highlights(page)).toHaveText(["clock", "palace"]);
  await view(page, "Ideas");
  await expect(card(page)).toHaveCount(1);
  await expect(lines(page)).toHaveCount(1);
  await expect(resolved(page).getByRole("listitem")).toHaveCount(0);
});

test("a card resolved on the board leaves the text, with Undo, Redo and Reopen", async ({
  page,
}) => {
  await open(page);
  await view(page, "Ideas");
  await card(page).click();
  await card(page).press("Delete");
  // Delete does nothing to a card, so only the button resolves it.
  await expect(card(page)).toHaveCount(1);
  await page
    .getByRole("region", { name: "Selected ideas" })
    .getByRole("button", { name: "Idea Inspector" })
    .press("Enter");
  await button(page, "Resolve").press("Enter");
  await expect(card(page)).toHaveCount(0);
  await view(page, "Text");
  await expect(highlights(page)).toHaveText(["palace"]);
  await chooseInMenu(page, "Undo");
  await expect(highlights(page)).toHaveText(["clock", "palace"]);
  await chooseInMenu(page, "Redo");
  await expect(highlights(page)).toHaveText(["palace"]);
  await page.clock.runFor(1000);
  await view(page, "Ideas");
  await button(page, "Reopen Who hears it?").press("Enter");
  await expect(card(page)).toHaveCount(1);
  await expect(lines(page)).toHaveCount(1);
  await view(page, "Text");
  await expect(highlights(page)).toHaveText(["clock", "palace"]);
});

test("All notes shows active, resolved or all of them, and resolves too", async ({ page }) => {
  await open(page, 320);
  await openAllNotes(page);
  await expect(show(page).getByRole("option")).toHaveText([
    "Active (2)",
    "Resolved (0)",
    "All (2)",
  ]);
  await button(page, "Resolve the note on “clock”").press("Enter");
  await expect(rows(page)).toHaveCount(1);
  // The focus goes to the note that is left.
  await expect(rows(page).getByRole("button").first()).toBeFocused();
  await show(page).selectOption({ label: "All (2)" });
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first()).toContainText("Resolved");
  const reopen = button(page, "Reopen the note on “clock”");
  await reopen.scrollIntoViewIfNeeded();
  await expect(reopen).toBeInViewport({ ratio: 1 });
  await expectAccessible(page);
  await reopen.press("Enter");
  await expect(button(page, "Resolve the note on “clock”")).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a note resolved in the Scene Inspector leaves its list, and its highlight", async ({
  page,
}) => {
  await open(page);
  await button(page, "Scene Inspector, The flight").click();
  const inspector = page.getByRole("region", { name: "Scene Inspector" });
  await inspector.getByRole("button", { name: "Notes (2)" }).click();
  await inspector.getByRole("button", { name: "Resolve the note on “clock”" }).press("Enter");
  const left = inspector.getByRole("button", { name: "Notes (1)" });
  await expect(left).toBeFocused();
  await expect(inspector.locator("[data-note]")).toHaveText(["palace"]);
  await expect(highlights(page)).toHaveText(["palace"]);
});

test("the list can still be opened when every note is resolved", async ({ page }) => {
  await open(page);
  await openAllNotes(page);
  await button(page, "Resolve the note on “clock”").press("Enter");
  await button(page, "Resolve the note on “palace”").press("Enter");
  await expect(list(page).getByText("No active notes.")).toBeVisible();
  await page.keyboard.press("Escape");
  await openAllNotes(page);
  await show(page).selectOption({ label: "Resolved (2)" });
  await expect(rows(page)).toHaveCount(2);
});

test("a resolved note inside another passage doesn’t keep that one from opening", async ({
  page,
}) => {
  const story = example();
  const [inner] = story.ideas;
  const outer = done(
    addNote(story, "flight", "text", {
      words: "The clock struck",
      highlighted: (id) =>
        story.scenes[0].text.replace(
          /The .* struck/,
          (words) => `<mark data-n="${id}">${words}</mark>`,
        ),
    }),
  ).story;
  await page.clock.install();
  await openKept(page, done(resolveIdeas(outer, [inner.id])).story);
  await view(page, "Text");
  const highlight = highlights(page).filter({ hasText: "clock" });
  await highlight.click();
  const words = page.getByRole("textbox", { name: "Note on “The clock struck”" });
  await expect(words).toBeVisible();
  await page.keyboard.press("Alt+Enter");
  await expect(words).toBeFocused();
});

test("a tag that narrows All notes can be turned off after its last note was resolved", async ({
  page,
}) => {
  await open(page);
  await openAllNotes(page);
  const time = list(page)
    .getByRole("group", { name: "Only with these tags" })
    .getByRole("button", { name: /Time$/ });
  await time.click();
  await expect(rows(page)).toHaveCount(1);
  await button(page, "Resolve the note on “clock”").click();
  await expect(rows(page)).toHaveCount(0);
  await expect(time).toHaveAttribute("aria-pressed", "true");
  await time.click();
  await expect(rows(page)).toHaveText([/palace/]);
});
