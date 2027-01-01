import { expect, test, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseChapters } from "./chapterBar.ts";
import { jotter, notesIn, withNotes } from "./jotterNotes.ts";
import { openKept } from "./open.ts";

const SCENES = 60;

/** Two chapters with thirty long scenes each. The notes say whose they are. */
function long(): Story {
  const words = `<p>${"She walks on through the rain. ".repeat(40)}</p>`.repeat(4);
  const scene = (at: number): Scene => ({
    id: `s${at}`,
    chapter: at <= SCENES / 2 ? "c1" : "c2",
    title: `Scene ${at}`,
    prompt: "",
    precis: "<p>In short.</p>",
    text: words,
    tags: [],
    color: null,
    stamps: [],
    importance: 2,
    target: null,
    angle: null,
  });
  const chapter = (id: string, title: string) => ({
    ...{ id, title, color: null },
  });
  const story: Story = {
    ...newStory("Cinder"),
    chapters: [chapter("c1", "Arrival"), chapter("c2", "Storm")],
    scenes: Array.from({ length: SCENES }, (_, i) => scene(i + 1)),
  };
  return withNotes(story, {
    book: "<p>Note on the book</p>",
    c1: "<p>Note on Arrival</p>",
    c2: "<p>Note on Storm</p>",
    ...Object.fromEntries(story.scenes.map(({ id }) => [id, `<p>Note on ${id.slice(1)}</p>`])),
  });
}

const notes = (page: Page) => notesIn(jotter(page));
const pageTab = (page: Page, name: string) =>
  jotter(page).getByRole("button", { name, exact: true });
const inText = (page: Page, at: number) => page.locator(`[data-reads="s${at}"]`);
const title = (page: Page, at: number) =>
  inText(page, at).getByRole("heading", { name: `Scene ${at}`, exact: true });
const draft = (page: Page, at: number) =>
  page.getByRole("textbox", { name: `Main text of Scene ${at}`, exact: true });

async function openText(page: Page) {
  await openKept(page, long());
  await page.getByRole("tab", { name: "Text", exact: true }).click();
  await page.getByRole("button", { name: "Jotter", exact: true }).click();
  await expect(notes(page)).toHaveText("Note on the book");
}

/** To the end of the story and back to a scene, as someone who reads. */
async function readOn(page: Page, to: number) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(inText(page, SCENES)).toBeInViewport();
  await inText(page, to).evaluate((element) => element.scrollIntoView({ block: "start" }));
  await expect(title(page, to)).toBeVisible();
}

test("the Jotter goes to the scene that is clicked, and reading on changes nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await openText(page);
  await readOn(page, 20);
  await expect(notes(page)).toHaveText("Note on the book");
  await title(page, 20).click();
  await expect(notes(page)).toHaveText("Note on 20");
  await inText(page, 21).getByRole("heading", { name: "Précis" }).click();
  await expect(notes(page)).toHaveText("Note on 21");
  await draft(page, 21).click();
  await expect(notes(page)).toHaveText("Note on 21");
  // From far down, the check would measure before the page has followed it to the top.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByText(/^Total /)).toBeInViewport({ ratio: 1 });
  await expectAccessible(page);

  // A page chosen by hand stays while reading, and on the same scene.
  await pageTab(page, "Chapter").click();
  await expect(notes(page)).toHaveText("Note on Arrival");
  await readOn(page, 45);
  await expect(notes(page)).toHaveText("Note on Arrival");
  await readOn(page, 21);
  await title(page, 21).click();
  await expect(notes(page)).toHaveText("Note on Arrival");
  await readOn(page, 45);
  await title(page, 45).click();
  await expect(notes(page)).toHaveText("Note on 45");
  await pageTab(page, "Book").click();
  await readOn(page, 10);
  await expect(notes(page)).toHaveText("Note on the book");
  await chooseChapters(page, "Storm");
  await expect(notes(page)).toHaveText("Note on 45");
});

test("the Jotter goes with the caret, and to what is chosen in the contents with keys", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await openText(page);
  await draft(page, 1).focus();
  await expect(notes(page)).toHaveText("Note on 1");
  await pageTab(page, "Book").focus();
  await page.keyboard.press("Enter");
  await expect(notes(page)).toHaveText("Note on the book");
  await page.getByRole("button", { name: "Contents", exact: true }).focus();
  await page.keyboard.press("Enter");
  const contents = page.getByRole("navigation", { name: "Contents" });
  await contents.locator('[data-scene="s33"]').focus();
  await expect(notes(page)).toHaveText("Note on the book");
  await page.keyboard.press("Enter");
  await expect(title(page, 33)).toBeFocused();
  await expect(notes(page)).toHaveText("Note on 33");
});

test.describe("with a finger", () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true });

  test("a tap goes to the scene, and a swipe doesn’t", async ({ page }) => {
    await openText(page);
    await title(page, 1).tap();
    await expect(notes(page)).toHaveText("Note on 1");
    await pageTab(page, "Chapter").tap();
    await expect(notes(page)).toHaveText("Note on Arrival");
    const before = await page.evaluate(() => window.scrollY);
    const finger = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", y: number) =>
      finger.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: 600, y }],
      });
    await touch("touchStart", 900);
    for (let y = 850; y >= 300; y -= 50) {
      // oxlint-disable-next-line no-await-in-loop -- a finger is in one place after the other
      await touch("touchMove", y);
    }
    await touch("touchEnd", 300);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 100);
    await expect(notes(page)).toHaveText("Note on Arrival");
    await readOn(page, 40);
    await title(page, 40).tap();
    await expect(notes(page)).toHaveText("Note on 40");
  });
});
