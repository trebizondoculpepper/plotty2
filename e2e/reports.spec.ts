import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { chooseInMenu } from "./open.ts";
import { asPublished, type Sent } from "./reports.ts";
import { example } from "./scenes.ts";

/** Stands in everything that the author of this story wrote. Nothing in Plotty has it. */
const SECRET = "Zebrine";

const kinds = (sent: readonly Sent[]) => new Set(sent.map(({ kind }) => kind));
const all = (sent: readonly Sent[], kind: string) =>
  sent.flatMap((item) => (item.kind === kind ? [item.text] : [])).join("\n");

/** Everything that an author can name or write has the word in it. */
function secretStory(): Story {
  const story = example();
  const words = (what: string) => `${SECRET} ${what}`;
  const idea = (id: string, more: Partial<Idea>): Idea => ({
    ...{ id, text: words("idea"), type: "event", x: 0, y: 0, where: "board" },
    ...{ reason: "", color: null, drawing: "", tags: ["tm"], became: [] },
    about: null,
    ...more,
  });
  return {
    ...story,
    title: words("title"),
    notes: `<p>${words("book notes")}</p>`,
    synopsis: `<p>${words("synopsis")}</p>`,
    chapters: story.chapters.map((chapter) => ({
      ...chapter,
      title: words(chapter.title),
      notes: words("chapter notes"),
    })),
    scenes: story.scenes.map((scene) => ({
      ...scene,
      title: words(scene.title),
      prompt: words("prompt"),
      precis: `<p>${words("precis")} <strong>${SECRET}</strong></p>`,
      text: `<p>${words("text")}</p>`,
      notes: words("notes"),
      tags: [{ tag: "tm", intensity: 3, role: words("role") }],
    })),
    tags: [
      {
        ...{ id: "tm", name: words("Mara"), type: "character", icon: "", color: "#aa0000" },
        ...{ description: words("description"), otherNames: [words("other")], notes: words("tag") },
      },
    ],
    ideas: [
      idea("ia", {}),
      idea("ib", { where: "retired", reason: words("reason"), tags: [] }),
      idea("ic", { about: { scene: "sash", passage: words("passage") } }),
    ],
  };
}

async function open(page: Page, story: Story) {
  await page.keyboard.press("Escape");
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Load story");
  const buffer = Buffer.from(writeStory(story));
  await (await chooser).setFiles({ name: `${SECRET}.story.ts`, mimeType: "text/plain", buffer });
  await expect(page).toHaveTitle(`Plotty: ${story.title}`);
}

test("nothing of a story is in what the published page reports", async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  const sent = await asPublished(page, baseURL ?? "");
  await open(page, secretStory());

  // Every view draws the story in its own way.
  const tabs = page.getByRole("tablist").first().getByRole("tab");
  const names = await tabs.allTextContents();
  expect(names.length).toBeGreaterThan(5);
  for (const name of names) {
    // One view after the other, as an author does.
    /* oxlint-disable no-await-in-loop */
    await page.getByRole("tab", { name, exact: true }).click();
    await expect(page.getByRole("tabpanel")).toBeVisible();
    await page
      .getByRole("tabpanel")
      .getByText(SECRET)
      .first()
      .hover({ timeout: 2000 })
      .catch(() => {});
    /* oxlint-enable no-await-in-loop */
  }
  // What is typed, looked for and changed.
  await page.getByRole("tab", { name: "Story", exact: true }).click();
  await page.getByRole("textbox", { name: "Title of the story" }).fill(`${SECRET} again`);
  await page.getByRole("textbox", { name: "Synopsis" }).click();
  await page.keyboard.type(`${SECRET} typed`);
  await page.getByRole("tab", { name: "Tags", exact: true }).click();
  await page.locator("button[data-tag]").first().click();

  // Mistakes that quote the story, in their words, their kind and what caused them.
  await page.evaluate((secret) => {
    const cause = new TypeError(`Cannot read properties of undefined (reading '${secret}')`);
    const error = new Error(`There is no scene “${secret}”`, { cause });
    error.name = secret;
    console.error(secret, error);
    const thrower = {
      [secret]: () => {
        throw error;
      },
    };
    // Outside this script, whose own mistakes the page doesn’t hear of.
    setTimeout(() => thrower[secret]?.());
    setTimeout(() => void Promise.reject(new Error(`{"title":"${secret}"} is not valid JSON`)));
    setTimeout(() => void Promise.reject({ [secret]: secret }));
  }, SECRET);
  // A file that is refused leaves a log.
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "Load story");
  const buffer = Buffer.from(`${SECRET} is no story`);
  await (await chooser).setFiles({ name: `${SECRET}.txt`, mimeType: "text/plain", buffer });

  const expected = ["event", "replay_event", "replay_recording", "span", "log"];
  await expect
    .poll(() => expected.filter((kind) => !kinds(sent).has(kind)), { timeout: 60_000 })
    .toEqual([]);
  // The rest of the recording is sent when the page is hidden.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => all(sent, "replay_recording")).toContain("ui.click");
  await expect.poll(() => all(sent, "event").split("\n").length).toBe(3);

  for (const { kind, text } of sent) {
    expect(text.toLowerCase().includes(SECRET.toLowerCase()), `${kind}: ${around(text)}`).toBe(
      false,
    );
  }
  // Which build, browser and view it was, and not the line in which a browser describes itself.
  const events = all(sent, "event");
  const label = page.locator("[data-commit]");
  expect(events).toContain(`"commit":"${await label.getAttribute("data-commit")}"`);
  expect(events).toContain('"browser":{"name":"Chrome","version":');
  expect(events).toContain('"environment":"production"');
  expect(events).toContain('"view":"tags"');
  expect(events).toContain('"operation":"background"');
  expect(sent.filter(({ text }) => text.includes("Mozilla/"))).toEqual([]);
  // It still says what went wrong and where, and shows the page.
  expect(all(sent, "event")).toContain("Cannot read properties of undefined");
  expect(all(sent, "log")).toContain("A story couldn’t be opened");
  expect(all(sent, "replay_recording")).toContain("***");
});

/** Where the word stands, for whoever has to mend it. */
function around(text: string): string {
  const at = text.toLowerCase().indexOf(SECRET.toLowerCase());
  return at < 0 ? "" : text.slice(Math.max(0, at - 200), at + 60);
}

test("a copy that isn’t the published page sends nothing", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  await page.goto("./");
  await expect(page.getByRole("dialog", { name: "New story" })).toBeVisible();
  await page.evaluate(() => setTimeout(() => void Promise.reject(new Error("Not reported"))));
  await page.waitForLoadState("networkidle");
  expect(asked.filter((url) => new URL(url).hostname !== "localhost")).toEqual([]);
});

test("the published page works when Sentry can’t be reached", async ({ page, baseURL }) => {
  await asPublished(page, baseURL ?? "");
  await page.route("https://*.sentry.io/**", (route) => route.abort());
  await open(page, secretStory());
  await page.evaluate(() => setTimeout(() => void Promise.reject(new Error("Lost"))));
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await expect(page.getByRole("tabpanel")).toContainText(SECRET);
});

test("a mistake from before the part that reports has loaded is reported", async ({
  page,
  baseURL,
}) => {
  let load = () => {};
  const ready = new Promise<void>((resolve) => {
    load = resolve;
  });
  const sent = await asPublished(page, baseURL ?? "", ready);
  await page.evaluate((secret) => {
    setTimeout(() => {
      throw new TypeError(`Cannot read properties of undefined (reading '${secret}')`);
    });
    setTimeout(() => void Promise.reject(new Error(secret)));
  }, SECRET);
  await page.evaluate(() => new Promise((done) => setTimeout(done, 100)));
  expect(sent).toEqual([]);
  load();
  await expect
    .poll(() => sent.filter(({ kind }) => kind === "event").length, { timeout: 30_000 })
    .toBe(2);
  const events = all(sent, "event");
  expect(events).toContain("Cannot read properties of undefined");
  expect(events).toContain('"operation":"action"');
  expect(events).toContain('"operation":"background"');
  expect(events).not.toContain(SECRET);
});
