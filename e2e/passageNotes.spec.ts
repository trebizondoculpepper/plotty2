import { expect, test, type Page } from "@playwright/test";
import { newStory, type Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, openBlank } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const panel = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });
const text = (page: Page, name: "Précis" | "Main text") =>
  panel(page).getByRole("textbox", { name, exact: true });
const addNote = (page: Page, name: "Précis" | "Main text") =>
  panel(page)
    .getByRole("toolbar", { name: `Format of ${name}` })
    .getByRole("button", { name: "+ Add note" });
const notes = (page: Page) => panel(page).getByRole("region", { name: "Notes" });
const words = (page: Page, passage: string) =>
  notes(page).getByRole("textbox", { name: `Note on “${passage}”` });
const highlights = (page: Page) => panel(page).locator("[data-note]");
const numbers = (page: Page) =>
  panel(page)
    .locator("sup[data-number]")
    .evaluateAll((all) => all.map((each) => each.getAttribute("data-number")).join(" "));
const tab = (page: Page, name: string) => page.getByRole("tab", { name });
const board = (page: Page) => page.getByRole("region", { name: "Board" });

const PRECIS = "She runs from the ball at midnight.";
const LONG = Array.from({ length: 40 }, (_, i) => `<p>Line ${i + 1} of the night.</p>`).join("");

function example(): Story {
  const blank = newStory("Cinderella");
  const rest = {
    prompt: "",
    notes: "",
    tags: [],
    color: null,
    stamps: [],
    importance: 2 as const,
    target: null,
    chapter: "cone",
  };
  return {
    ...blank,
    chapters: [{ id: "cone", title: "The palace", color: null, notes: "" }],
    scenes: [
      {
        ...rest,
        id: "sflight",
        title: "The flight",
        precis: `<p>${PRECIS}</p><p>A shoe stays behind.</p>`,
        text: `${LONG}<p>The clock struck twelve.</p>`,
      },
      { ...rest, id: "ssearch", title: "The search", precis: "<p>He looks.</p>", text: "" },
    ],
  };
}

/** Long enough for the next change to be a step of its own for Undo. */
const pause = (page: Page) => page.clock.runFor(1000);

/** Not with the mouse, because the window can cover the scene. */
async function openScene(page: Page, id: string) {
  const scene = page.locator(`[data-scene="${id}"]`).first();
  await scene.dispatchEvent("click");
  await scene.focus();
  await page.keyboard.press("Enter");
}

/** Selects words in a text, as dragging over them does. */
async function select(page: Page, field: "Précis" | "Main text", from: string, to = from) {
  await text(page, field).focus();
  await text(page, field).evaluate(
    (element, [first, last]) => {
      const all = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let begun = false;
      for (let node = all.nextNode(); node; node = all.nextNode()) {
        const content = node.textContent ?? "";
        const at = content.indexOf(first);
        if (!begun && at >= 0) {
          range.setStart(node, at);
          begun = true;
        }
        const end = content.lastIndexOf(last);
        if (begun && end >= 0) {
          range.setEnd(node, end + last.length);
          break;
        }
      }
      const selection = getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    },
    [from, to],
  );
}

async function note(page: Page, field: "Précis" | "Main text", passage: string, about = "") {
  await select(page, field, passage);
  await addNote(page, field).click();
  await expect(words(page, passage)).toBeFocused();
  await pause(page);
  if (about === "") return;
  await page.keyboard.type(about);
  // Leaving the field keeps what was typed.
  await page.keyboard.press("Tab");
  await pause(page);
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1280, height: 1000 });
  await openBlank(page);
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Load story");
  const buffer = Buffer.from(writeStory(example()));
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
  await expect(page).toHaveTitle("Plotty: Cinderella");
  await tab(page, "Wheel").click();
  await openScene(page, "sflight");
  await expect(text(page, "Précis")).toBeVisible();
  await pause(page);
});

test("a passage gets a note to type in, which one Undo takes back with its highlight", async ({
  page,
}) => {
  await expect(notes(page)).toHaveCount(0);
  await note(page, "Précis", "midnight", "Too early? See https://www.example.org/clocks.");
  await expect(highlights(page)).toHaveText(["midnight"]);
  await expect(text(page, "Précis")).toContainText(PRECIS);
  await expect(notes(page).getByRole("link", { name: "example.org/clocks" })).toHaveAttribute(
    "href",
    "https://www.example.org/clocks",
  );
  await expectAccessible(page);
  await chooseInMenu(page, "Undo");
  await expect(words(page, "midnight")).toHaveValue("");
  await chooseInMenu(page, "Undo");
  await expect(highlights(page)).toHaveCount(0);
  await expect(notes(page)).toContainText("Highlight a passage and press Add note.");
  await chooseInMenu(page, "Redo");
  await expect(highlights(page)).toHaveText(["midnight"]);
});

test("without words in one paragraph a hint says so for three seconds", async ({ page }) => {
  const tools = panel(page).getByRole("toolbar", { name: "Format of Précis" });
  await addNote(page, "Précis").click();
  await expect(tools).toContainText("Highlight some text first");
  await pause(page);
  await expect(tools).toContainText("Highlight some text first");
  await page.clock.runFor(2100);
  await expect(tools).not.toContainText("Highlight");
  await select(page, "Précis", "midnight", "shoe");
  await addNote(page, "Précis").click();
  await expect(tools).toContainText("Highlight within one paragraph");
  await expect(highlights(page)).toHaveCount(0);
});

test("notes are numbered by place, and one inside another goes without the other", async ({
  page,
}) => {
  await note(page, "Main text", "twelve");
  await note(page, "Précis", "midnight");
  await note(page, "Précis", "ball");
  expect(await numbers(page)).toBe("1 2 3");
  await expect(panel(page).getByRole("button", { name: "Notes (3)" })).toBeVisible();
  await select(page, "Précis", "from the ", "ball");
  await addNote(page, "Précis").click();
  await pause(page);
  await expect(words(page, "from the ball")).toBeFocused();
  expect(await numbers(page)).toBe("1 2 3 4");
  await button(page, "Delete the note on “ball”").click();
  await expect(notes(page).getByRole("textbox")).toHaveCount(3);
  await expect(words(page, "from the ball")).toBeVisible();
  await expect(text(page, "Précis")).toContainText(PRECIS);
  await chooseInMenu(page, "Undo");
  await expect(words(page, "ball")).toBeVisible();
  expect(await numbers(page)).toBe("1 2 3 4");
});

test("a highlight selects its note, and a note goes to its passage", async ({ page }) => {
  await note(page, "Précis", "ball");
  await note(page, "Main text", "twelve");
  const twelve = highlights(page).getByText("twelve");
  const show = (passage: string) =>
    notes(page)
      .getByRole("button", { name: `“${passage}”` })
      .first();
  await highlights(page).getByText("ball").click();
  await expect(show("ball")).toHaveAttribute("aria-pressed", "true");
  await expect(show("twelve")).toHaveAttribute("aria-pressed", "false");
  await expect(twelve).not.toBeInViewport();
  await show("twelve").click();
  await page.clock.runFor(100);
  await expect(twelve).toBeInViewport();
});

test("a note stays when its passage goes, and can be attached again", async ({ page }) => {
  await note(page, "Précis", "midnight", "Too early?");
  await select(page, "Précis", "midnight");
  await page.keyboard.press("Backspace");
  await expect(notes(page)).toContainText("“midnight” · passage gone");
  await expect(words(page, "midnight")).toHaveValue("Too early?");
  await pause(page);
  await page.keyboard.press("ArrowLeft");
  await page.getByRole("button", { name: /^Re-attach/ }).click();
  await expect(notes(page)).toContainText("Highlight some text first");
  await select(page, "Précis", "shoe");
  await page.getByRole("button", { name: /^Re-attach/ }).click();
  await expect(words(page, "shoe")).toHaveValue("Too early?");
  await expect(highlights(page)).toHaveText(["shoe"]);
});

test("words changed inside a highlight stay highlighted, and the note keeps the passage", async ({
  page,
}) => {
  await note(page, "Précis", "midnight");
  await select(page, "Précis", "night");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("dle of the ");
  await expect(highlights(page)).toHaveText(["middle of the night"]);
  await expect(words(page, "midnight")).toBeVisible();
  // What was typed is all that Cmd+Z in the text takes back.
  await page.keyboard.press("ControlOrMeta+z");
  await expect(highlights(page)).toHaveText(["midnight"]);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(highlights(page)).toHaveText(["midnight"]);
});

test("the note is an idea on the board, with a way to the passage and back", async ({ page }) => {
  await note(page, "Main text", "twelve");
  await tab(page, "Ideas").click();
  const card = board(page).getByRole("button", { name: "“twelve” ¶ The flight, Event" });
  await expect(card).toBeVisible();
  await button(page, "Close Scene Inspector").click();
  await expectAccessible(page);
  await card.getByText("¶ The flight").click();
  await page.clock.runFor(100);
  await expect(highlights(page)).toHaveText(["twelve"]);
  await expect(highlights(page)).toBeInViewport();
  await words(page, "twelve").fill("Count them");
  await tab(page, "Wheel").click();
  await page.getByRole("button", { name: /^Open in Ideas/ }).click();
  await page.clock.runFor(100);
  const named = board(page).getByRole("button", { name: "Count them ¶ The flight, Event" });
  await expect(named).toHaveAttribute("aria-pressed", "true");
  await expect(named).toBeFocused();
  // Retired, it is no longer a note, and keeps the words of its passage.
  await button(page, "Retire").click();
  await expect(notes(page)).not.toContainText("twelve");
  await expect(page.getByRole("region", { name: "Retired" }).getByRole("listitem")).toContainText(
    "Count them\n“twelve”",
    { useInnerText: true },
  );
});

test("the button beside the board opens the scene too, and unfolds its text", async ({ page }) => {
  await note(page, "Main text", "twelve", "Count them");
  await panel(page)
    .getByRole("button", { name: /^▾ Main text|Main text —/ })
    .click();
  await expect(text(page, "Main text")).toHaveCount(0);
  await button(page, "Close Scene Inspector").click();
  await tab(page, "Ideas").click();
  await board(page).getByRole("button", { name: "Count them" }).click();
  await page
    .getByRole("region", { name: "Selected ideas" })
    .getByRole("button", { name: "¶ The flight" })
    .click();
  await page.clock.runFor(100);
  await expect(highlights(page)).toHaveText(["twelve"]);
  await expect(highlights(page)).toBeInViewport();
});

test("notes are there after the page is refreshed, and go to the scene that is shown", async ({
  page,
}) => {
  await note(page, "Précis", "midnight", "Too early?");
  await page.clock.runFor(5000);
  await page.reload();
  await openScene(page, "ssearch");
  await expect(notes(page)).toContainText("Highlight a passage and press Add note.");
  await openScene(page, "sflight");
  await expect(words(page, "midnight")).toHaveValue("Too early?");
  await expect(highlights(page)).toHaveText(["midnight"]);
});
