import { filterBy } from "./filters.ts";
import { toMargin, chooseIn, expectOn, optionsOf } from "./inspector.ts";
import { message } from "./byName.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { choosePlace, expectAutosaved } from "./autosaved.ts";
import { books, showMyStories, titlesOnShelf } from "./myStories.ts";
import { chooseInMenu, closeUploaded } from "./open.ts";
import { expectTitle, rename } from "./storyTitle.ts";
import { jotter } from "./jotterNotes.ts";
import { asPublished, type Sent } from "./reports.ts";
import { example } from "./scenes.ts";
import { openTag } from "./tagType.ts";
import { addTag } from "../src/model/tags.ts";
import { done } from "../src/testing/done.ts";
import { placeNotes } from "./textOptions.ts";

/** Stands in everything that the author of this story wrote. Nothing in Plotty has it. */
const SECRET = "Zebrine";

const kinds = (sent: readonly Sent[]) => new Set(sent.map(({ kind }) => kind));
const all = (sent: readonly Sent[], kind: string) =>
  sent.flatMap((item) => (item.kind === kind ? [item.text] : [])).join("\n");

/** Under which word System settings explains each kind of thing that is sent. */
const EXPLAINED: Readonly<Record<string, string>> = {
  ...{ event: "Errors:", session: "Visits:", client_report: "Visits:", log: "Logs:" },
  ...{ span: "Times:", trace_metric: "Counts:" },
  ...{ replay_event: "Recordings:", replay_recording: "Recordings:" },
};

/** Everything that an author can name or write has the word in it. */
function secretStory(): Story {
  const story = example();
  const words = (what: string) => `${SECRET} ${what}`;
  const idea = (id: string, more: Partial<Idea>): Idea => ({
    ...{ id, text: words("idea"), type: "event", x: 0, y: 0, where: "board" },
    ...{ reason: "", color: null, drawing: "", tags: ["tm"], became: [], belongsTo: [] },
    passages: [],
    ...more,
  });
  return {
    ...story,
    title: words("title"),
    synopsis: `<p>${words("synopsis")}</p>`,
    chapters: story.chapters.map((chapter) => ({
      ...chapter,
      title: words(chapter.title),
    })),
    scenes: story.scenes.map((scene) => ({
      ...scene,
      title: words(scene.title),
      prompt: words("prompt"),
      precis: `<p>${words("precis")} <strong>${SECRET}</strong></p>`,
      text: `<p>${words("text")}</p>`,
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
      idea("ic", { passages: [{ id: "ic", scene: "sash", words: words("passage") }] }),
    ],
  };
}

async function open(page: Page, story: Story) {
  await page.keyboard.press("Escape");
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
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
  await page.getByRole("tab", { name: "Setup", exact: true }).click();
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
  await chooseInMenu(page, "Upload story");
  const buffer = Buffer.from(`${SECRET} is no story`);
  await (await chooser).setFiles({ name: `${SECRET}.txt`, mimeType: "text/plain", buffer });

  const expected = ["event", "replay_event", "replay_recording", "span", "log", "trace_metric"];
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

  // And all of it is explained where it is allowed.
  await openSettings(page);
  const told = await page
    .getByRole("region", { name: "Privacy and diagnostics" })
    .getByRole("listitem")
    .locator("strong")
    .allTextContents();
  const found = [...kinds(sent)].filter((kind) => kind !== "envelope");
  expect(found.filter((kind) => !told.includes(EXPLAINED[kind] ?? kind))).toEqual([]);
  expect(new Set(Object.values(EXPLAINED))).toEqual(new Set(told));
});

test("privacy is explained where the search leads, for the keys and a narrow window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("./");
  await expect(page.getByRole("dialog", { name: "New story" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("privacy");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(diagnostics(page)).toBeFocused();
  const part = page.getByRole("region", { name: "Privacy and diagnostics" });
  await expect(part).toContainText("This copy of Plotty never sends any.");
  const end = part.getByText("What was sent before stays at Sentry.");
  await expect(async () => {
    await page.keyboard.press("PageDown");
    await expect(end).toBeInViewport({ timeout: 200 });
  }).toPass();
  await expect(diagnostics(page)).toBeFocused();
  expect(await part.evaluate((it) => it.scrollWidth <= it.clientWidth)).toBe(true);
  await expectAccessible(page);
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
  const sent = await asPublished(page, baseURL ?? "", { ready });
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

const diagnostics = (page: Page) =>
  page.getByRole("switch", { name: "Send diagnostics to Sentry", exact: true });
const fail = (page: Page) =>
  page.evaluate(() => {
    setTimeout(() => {
      throw new TypeError("Cannot read properties of undefined");
    });
  });
const events = (sent: readonly Sent[]) => sent.filter(({ kind }) => kind === "event").length;

/** Longer than anything waits before it is sent, and then the page is hidden, which sends the rest. */
async function waitForAll(page: Page) {
  await page.waitForTimeout(7000);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(500);
}

async function openSettings(page: Page) {
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "System settings");
}

test("nothing is sent until the author allows it, whatever is kept", async ({ page, baseURL }) => {
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  const sent = await asPublished(page, baseURL ?? "", { isAllowed: false });
  await fail(page);
  await waitForAll(page);
  await page.evaluate(() => localStorage.setItem("plotty.device.diagnostics-and-uses", "maybe"));
  await page.reload();
  await fail(page);
  await waitForAll(page);
  expect(sent).toEqual([]);
  expect(asked.filter((url) => /sentry/i.test(url))).toEqual([]);
  await openSettings(page);
  await expect(diagnostics(page)).not.toBeChecked();
  await expectAccessible(page);
});

test("turned off, it stops at once, and later tells nothing of what was before", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(90_000);
  const sent = await asPublished(page, baseURL ?? "", { isAllowed: false });
  await openSettings(page);
  await diagnostics(page).press("Space");
  await expect(diagnostics(page)).toBeChecked();
  await fail(page);
  await expect.poll(() => events(sent), { timeout: 30_000 }).toBe(1);
  await expect.poll(() => kinds(sent).has("replay_recording"), { timeout: 30_000 }).toBe(true);

  // A log and a part of the recording wait when it is turned off.
  await page.keyboard.press("Escape");
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  await (
    await chooser
  ).setFiles({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("No story") });
  await expect(message(page, "The file wasn’t opened")).toBeVisible();
  await openSettings(page);
  await diagnostics(page).press("Space");
  await expect(diagnostics(page)).not.toBeChecked();
  const before = sent.length;
  await fail(page);
  await waitForAll(page);
  expect(sent.slice(before)).toEqual([]);

  // Allowed again, this page stays silent and says so. The next one reports.
  await diagnostics(page).press("Space");
  await expect(page.getByRole("status").filter({ hasText: "Reports start again" })).toBeVisible();
  await fail(page);
  await waitForAll(page);
  expect(sent.slice(before)).toEqual([]);
  await page.reload();
  await expect(page.getByRole("tablist").first()).toBeVisible();
  await fail(page);
  await expect.poll(() => events(sent.slice(before)), { timeout: 30_000 }).toBe(1);
  expect(kinds(sent.slice(before)).has("log")).toBe(false);

  // A no is there after a reload and in another story, and then not even the part that reports loads.
  await openSettings(page);
  await diagnostics(page).press("Space");
  await expect(diagnostics(page)).not.toBeChecked();
  const last = sent.length;
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  await page.reload();
  const start = page.getByRole("dialog", { name: "New story" });
  await start.getByRole("radio", { name: "Cinderella", exact: true }).check();
  await start.getByRole("button", { name: "Create story", exact: true }).click();
  await expect(page).toHaveTitle("Plotty: Cinderella");
  await fail(page);
  await waitForAll(page);
  expect(sent.slice(last)).toEqual([]);
  expect(asked.filter((url) => /sentry/i.test(url))).toEqual([]);
  await openSettings(page);
  await expect(diagnostics(page)).not.toBeChecked();
});

/** The names of what was counted, in the order of the alphabet. */
const uses = (sent: readonly Sent[]) =>
  sent
    .filter(({ kind }) => kind === "trace_metric")
    .flatMap(({ text }) => [...text.matchAll(/"name":"([^"]*)"/g)].map(([, name]) => name))
    .toSorted((a, b) => a.localeCompare(b));

test("a use is counted once, by its fixed name, whichever way it was done", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(120_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  const view = (name: string) =>
    page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name, exact: true });

  // With the mouse, and again on the one that is open, which is no use.
  await view("Threads").click();
  await view("Threads").click();
  await view("Encounters").click();
  // With keys, by a command of the search, and by a double click.
  await view("Encounters").focus();
  await page.keyboard.press("ArrowRight");
  await expect(view("Intensity")).toHaveAttribute("aria-selected", "true");
  await page.getByRole("combobox", { name: "Search" }).fill("Scenes");
  await page
    .getByRole("option", { name: /^Scenes/ })
    .first()
    .click();
  await expect(view("Scenes")).toHaveAttribute("aria-selected", "true");
  const inspector = page.getByRole("region", { name: "Scene Inspector" });
  // Without a scene it opens empty.
  await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
  await expect(inspector).toBeVisible();
  await page.getByRole("button", { name: "Close Scene Inspector" }).click();
  // What the search finds is a use of the search, also when it is a note.
  await page.getByRole("combobox", { name: "Search" }).fill("passage");
  await page.getByRole("option").first().click();
  await expect(inspector.locator("[data-passage]")).toBeFocused();
  await page.getByRole("button", { name: "Close Scene Inspector" }).click();
  await page.locator('[data-scene="sash"]').dblclick({ position: { x: 100, y: 4 } });
  await expect(inspector).toBeVisible();
  // It is open already.
  await page.locator('[data-scene="sash"]').dblclick({ position: { x: 100, y: 4 } });
  // A window that is cancelled is no export.
  await closeUploaded(page);
  await chooseInMenu(page, "Export Markdown");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await chooseInMenu(page, "Export Markdown");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await download;
  // The second has nothing to save.
  await chooseInMenu(page, "Save story");
  await expect(message(page, "in My Stories on this browser")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+s");
  await expect(message(page, "is saved already")).toBeVisible();
  // The keys count as the menu does, and take along what is being typed.
  await inspector.getByRole("textbox", { name: "Title" }).fill("Ember");
  await page.keyboard.press("ControlOrMeta+s");
  await expect(message(page, "What you saved before is kept too.")).toBeVisible();
  const once = [
    ...["app.start", "export.markdown", "file.load", "scene.open"],
    ...[
      "version.save",
      "version.save",
      "view.encounters",
      "view.intensity",
      "view.scenes",
      "view.threads",
    ],
  ];
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(once);

  // What is open again after a refresh wasn't opened by the author.
  const before = sent.length;
  await page.reload();
  await expect(view("Scenes")).toBeVisible();
  await waitForAll(page);
  expect(uses(sent.slice(before))).toEqual(["app.start"]);

  // Each is alone in its request, and has this in it and nothing else.
  const counters = sent.filter(({ kind }) => kind === "trace_metric");
  const version = await page.evaluate(() => document.body.innerText.match(/2\.\d+\.[\w.-]+/)?.[0]);
  for (const { text } of counters) {
    expect(text).not.toContain(SECRET);
    const rest = text
      .replaceAll(/"trace_id":"[\da-f]{32}"/g, '"trace_id":""')
      .replaceAll(/"timestamp":\d+/g, (time) => {
        expect(Number(time.split(":")[1]) % 3600).toBe(0);
        return '"timestamp":0';
      })
      .replaceAll(/"name":"[a-z.]+"/g, '"name":""')
      .replaceAll(`plotty@${version}`, "");
    const one = `{"name":"","type":"counter","value":1,"trace_id":"","timestamp":0,"attributes":{"sentry.release":{"value":"","type":"string"},"sentry.environment":{"value":"production","type":"string"}}}`;
    const settings = `"ingest_settings":{"infer_ip":"never","infer_user_agent":"never"}`;
    expect(rest.replaceAll(one, "1")).toMatch(
      new RegExp(`^{"version":2,${settings},"items":\\[1\\]}$`),
    );
  }
  const ids = counters.flatMap(({ text }) => text.match(/"trace_id":"\w+"/g) ?? []);
  expect(ids.length).toBe(once.length + 1);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) {
    expect(sent.filter(({ text }) => text.includes(id.slice(12, -1)))).toHaveLength(1);
  }

  // What waits when it is turned off is dropped, and nothing is counted after it.
  const last = sent.length;
  await view("Ideas").click();
  await openSettings(page);
  await diagnostics(page).press("Space");
  await page.keyboard.press("Escape");
  await view("Text").click();
  await waitForAll(page);
  expect(uses(sent.slice(last))).toEqual([]);
});

test("linking an idea to the story is one use, and so is ending that, from either side", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1500, height: 1000 });
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  const dialog = page.getByRole("dialog");

  // From a chapter, with the keys. Cancelled it is no use.
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  for (const last of ["Escape", "Enter"]) {
    await page.getByRole("button", { name: /^Menu of .* Storm$/ }).press("Enter");
    await page.getByRole("menuitem", { name: "Link existing idea…" }).press("Enter");
    await dialog.getByRole("radio").first().press("Space");
    await page.keyboard.press(last);
    await expect(dialog).toHaveCount(0);
  }
  // From the idea, with the mouse.
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await page.locator(".react-flow__node").last().dblclick();
  await page.getByRole("button", { name: "Link to scene, chapter or book…" }).click();
  await dialog.getByRole("radio", { name: /^Scene: .* Snow/ }).click();
  await dialog.getByRole("button", { name: "Link", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("button", { name: "Link to scene, chapter or book…" }).click();
  await dialog.getByRole("radio", { name: "Whole book" }).click();
  await dialog.getByRole("button", { name: "Link", exact: true }).click();
  await expect(dialog).toHaveCount(0);

  await page.getByRole("button", { name: /^Unlink Scene: .* Snow/ }).click();
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await page.getByRole("button", { name: /^Menu of .* Storm$/ }).press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector" }).press("Enter");
  await page
    .getByRole("region", { name: "Linked ideas" })
    .getByRole("button", { name: /^Unlink/ })
    .press("Enter");

  const once = [
    "idea.belong.book",
    "idea.belong.chapter",
    "idea.belong.scene",
    "idea.unlink",
    "idea.unlink",
  ];
  const ideas = () => uses(sent).filter((use) => use.startsWith("idea."));
  await expect.poll(ideas, { timeout: 30_000 }).toEqual(once);
  await waitForAll(page);
  expect(ideas()).toEqual(once);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("linking an idea to a passage is one use, and so is ending that", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1500, height: 1000 });
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Text", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const text = page.getByRole("textbox", { name: /^Main text of / }).first();
  // Cancelled it is no use.
  for (const last of ["Escape", "Enter"]) {
    await text.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.getByRole("button", { name: /^Link existing idea… to the sel/ }).press("Enter");
    await dialog.getByRole("radio").first().press("Space");
    await page.keyboard.press(last);
    await expect(dialog).toHaveCount(0);
  }
  await page.getByRole("button", { name: /^Unlink the note from/ }).press("Enter");

  const once = ["note.link", "note.unlink"];
  const notes = () => uses(sent).filter((use) => use.startsWith("note."));
  await expect.poll(notes, { timeout: 30_000 }).toEqual(once);
  await waitForAll(page);
  expect(notes()).toEqual(once);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("letting the margin notes float, or one alone, is one use each time, and putting them back is none", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1500, height: 1000 });
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Text", exact: true }).click();
  await page
    .getByRole("textbox", { name: /^Main text of / })
    .first()
    .click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.getByRole("button", { name: "+ Add note" }).press("Enter");
  // Another place is the same use.
  await placeNotes(page, "Floating");
  await placeNotes(page, "Dock left");
  await toMargin(page);
  await placeNotes(page, "Dock right");
  await placeNotes(page, "In margin");

  // One note alone is another use. Going to its window again is none.
  const closed = page.getByRole("button", { name: /^Note 1 on/ });
  const detach = page.getByRole("button", { name: /^Detach note on/ });
  const back = () => toMargin(page);
  await detach.press("Enter");
  await closed.press("Enter");
  await back();
  await closed.click();
  await detach.click();
  await back();

  const twice = ["note.detach", "note.detach", "notes.float", "notes.float"];
  const notes = () => uses(sent).filter((use) => use.startsWith("note"));
  await expect.poll(notes, { timeout: 30_000 }).toEqual(twice);
  await waitForAll(page);
  expect(notes()).toEqual(twice);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("hiding the list of what is selected and showing it again are a use each, and selecting is none", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Threads", exact: true }).click();
  const scene = page.locator("[data-scene-row] [data-scene]").first();
  await scene.click();
  await page.getByRole("button", { name: "Clear selection" }).click();
  await scene.click();
  await page.getByRole("button", { name: "Close Selected" }).click();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Selected", exact: true })).toBeFocused();
  const twice = ["threads.selection", "threads.selection"];
  const own = () => uses(sent).filter((use) => use.startsWith("threads."));
  await expect.poll(own, { timeout: 30_000 }).toEqual(twice);
  await waitForAll(page);
  expect(own()).toEqual(twice);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("a note that is added in the Jotter is a use, and one that is cancelled or blank isn’t", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1400, height: 1000 });
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("button", { name: "Jotter", exact: true }).click();
  const add = jotter(page).getByRole("button", { name: /^Add note on / });
  for (const [words, last] of [
    ["", "Save"],
    [SECRET, "Cancel"],
    [SECRET, "Save"],
  ]) {
    await add.press("Enter");
    await page.keyboard.type(words);
    await jotter(page).getByRole("button", { name: last, exact: true }).press("Enter");
    await expect(add).toBeVisible();
  }
  const noted = () => uses(sent).filter((use) => use.startsWith("jotter."));
  await expect.poll(noted, { timeout: 30_000 }).toEqual(["jotter.add"]);
  // The window of a menu or an Inspector saves the same kind of note, and counts it once.
  await page.getByRole("tab", { name: "Tags", exact: true }).click();
  await openTag(page, SECRET);
  const more = page.getByRole("button", { name: "Add note…" });
  for (const last of ["Cancel", "Save"]) {
    await more.press("Enter");
    await page.keyboard.type(SECRET);
    await page.getByRole("dialog").getByRole("button", { name: last }).press("Enter");
    await expect(more).toBeFocused();
  }
  await expect.poll(noted, { timeout: 30_000 }).toEqual(["jotter.add", "jotter.add"]);
  await waitForAll(page);
  expect(noted()).toHaveLength(2);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("connecting several scenes is one use once it is saved, and says nothing of the words", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  const rows = page.locator("[role=row][data-scene]");
  const at = { position: { x: 4, y: 26 } };
  await rows.nth(0).click(at);
  await rows.nth(1).click({ ...at, modifiers: ["ControlOrMeta"] });
  const dialog = page.getByRole("dialog");
  for (const last of ["Cancel", "Save"]) {
    await page.getByRole("button", { name: "Scene actions" }).press("Enter");
    await page.getByRole("menuitem", { name: "Create narrative relationship…" }).press("Enter");
    // Without words it isn't saved.
    await dialog.getByRole("button", { name: "Save" }).press("Enter");
    await expect(dialog.getByRole("alert")).toBeVisible();
    await page.keyboard.type(SECRET);
    await dialog.getByRole("button", { name: last }).press("Enter");
    await expect(dialog).toHaveCount(0);
  }
  const related = () => uses(sent).filter((use) => /^(idea|jotter)\./.test(use));
  await expect.poll(related, { timeout: 30_000 }).toEqual(["idea.relate"]);
  await waitForAll(page);
  expect(related()).toHaveLength(1);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("turning both rings by dragging is one use, and one that is called off isn’t", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1000, height: 1400 });
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Wheel" }).click();
  const box = await page.locator('[data-rim="the story"] circle').boundingBox();
  if (!box) throw new Error("There is no ring");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const at = (angle: number) =>
    page.mouse.move(x - (box.width / 2) * Math.cos(angle), y - (box.width / 2) * Math.sin(angle), {
      steps: 4,
    });
  for (const isCalledOff of [false, true]) {
    await at(0);
    await page.keyboard.down("Shift");
    await page.mouse.down();
    await at(0.4);
    if (isCalledOff) await page.keyboard.press("Escape");
    await page.mouse.up();
    await page.keyboard.up("Shift");
  }
  // One ring alone is another thing.
  await at(0);
  await page.mouse.down();
  await at(0.4);
  await page.mouse.up();
  // Hiding the controls and showing them again are one use each.
  await page.getByRole("button", { name: "Hide rotation controls" }).click();
  await page.getByRole("button", { name: "View options" }).press("Enter");
  await page.getByRole("switch", { name: "Show rotation controls" }).press("Space");
  await page.getByRole("switch", { name: "Show unplaced ring" }).press("Space");
  const turned = () => uses(sent).filter((use) => use.startsWith("wheel."));
  const expected = ["wheel.both", "wheel.controls", "wheel.controls", "wheel.unplaced"];
  await expect.poll(turned, { timeout: 30_000 }).toEqual(expected);
  await waitForAll(page);
  expect(turned()).toEqual(expected);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("replacing words is one use, for one or for all at once, and finding them isn’t", async ({
  page,
  baseURL,
}) => {
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Text" }).click();
  await page.getByRole("button", { name: "Find and Replace" }).click();
  const panel = page.getByRole("region", { name: "Find and Replace" });
  await panel.getByLabel("Find", { exact: true }).fill(SECRET);
  await panel.getByRole("button", { name: "Next" }).click();
  await panel.getByLabel("Replace with").fill(`${SECRET} ${SECRET}`);
  await panel.getByRole("button", { name: "Replace", exact: true }).click();
  await panel.getByRole("button", { name: /^Replace all/ }).press("Enter");
  // Nothing is left for it.
  await panel.getByRole("button", { name: "Replace all (0)" }).press("Enter");
  const replaced = () => uses(sent).filter((use) => use.startsWith("text."));
  await expect.poll(replaced, { timeout: 30_000 }).toEqual(["text.replace", "text.replace"]);
  await waitForAll(page);
  expect(replaced()).toEqual(["text.replace", "text.replace"]);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("opening another story is one use and renaming it is one, and looking is none", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await expectAutosaved(page);
  await chooseInMenu(page, "New story");
  await page.getByRole("button", { name: "Create story" }).click();
  await rename(page, `${SECRET} two`);
  await expectAutosaved(page);
  await showMyStories(page);
  // The one that is open is no other.
  await books(page).first().locator("[data-cover]").click();
  await showMyStories(page);
  const other = books(page).last();
  await other.getByRole("button", { name: /^More for / }).click();
  await other.getByRole("button", { name: /^Rename / }).click();
  await page.keyboard.type(`${SECRET} three`);
  await page.keyboard.press("Enter");
  await expect(titlesOnShelf(page).first()).toHaveText(`${SECRET} three`);
  await titlesOnShelf(page).first().press("Enter");
  await expectTitle(page, `${SECRET} three`);
  const counted = () => uses(sent).filter((use) => /^stor(?:y\.open|ies)/.test(use));
  await expect.poll(counted, { timeout: 30_000 }).toEqual(["stories.rename", "story.open-copy"]);
  await waitForAll(page);
  expect(counted()).toEqual(["stories.rename", "story.open-copy"]);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("moving stories to Trash is one use, one or all, and taking them back is none", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await expectAutosaved(page);
  await chooseInMenu(page, "New story");
  await page.getByRole("button", { name: "Create story" }).click();
  await rename(page, `${SECRET} two`);
  await expectAutosaved(page);
  await showMyStories(page);
  const other = books(page).last();
  await other.getByRole("button", { name: /^More for / }).press("Enter");
  await other.getByRole("button", { name: /^Move to Trash: / }).press("Enter");
  await expect(books(page)).toHaveCount(1);
  await page.getByRole("button", { name: /^Undo: / }).click();
  await expect(books(page)).toHaveCount(2);
  await page.getByRole("button", { name: "Move all 2 stories to Trash" }).click();
  await expect(books(page)).toHaveCount(0);
  const counted = () => uses(sent).filter((use) => use.startsWith("stories."));
  await expect.poll(counted, { timeout: 30_000 }).toEqual(["stories.trash", "stories.trash"]);
  await waitForAll(page);
  expect(counted()).toEqual(["stories.trash", "stories.trash"]);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("a file that is added is one use, and one that is refused is none", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  const buffer = Buffer.from("No story");
  await (await chooser).setFiles({ name: `${SECRET}.md`, mimeType: "text/plain", buffer });
  await expect(message(page, "The file wasn’t opened")).toBeVisible();
  // With the keys it is one use too.
  const again = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Menu", exact: true }).press("Enter");
  await page.getByRole("menuitem", { name: "Upload story", exact: true }).press("Enter");
  const other = Buffer.from(writeStory({ ...secretStory(), title: `${SECRET} two` }));
  await (await again).setFiles({ name: "b.story.ts", mimeType: "text/plain", buffer: other });
  await expectTitle(page, `${SECRET} two`);
  // A new version of a story is a use of its own, and asking about it is none.
  const third = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  await (await third).setFiles({ name: "b.story.ts", mimeType: "text/plain", buffer: other });
  const asked = page.getByRole("dialog", { name: /is already in My Stories$/ });
  await asked.getByRole("radio", { name: /^Save as a new version/ }).check();
  await asked.getByRole("button", { name: "Upload" }).press("Enter");
  await expect(asked).toHaveCount(0);
  const added = () => uses(sent).filter((use) => /^(file|version)\./.test(use));
  const once = ["file.load", "file.load", "file.replace"];
  await expect.poll(added, { timeout: 30_000 }).toEqual(once);
  await waitForAll(page);
  expect(added()).toEqual(once);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("restoring an earlier version is one use, and looking at one or cancelling is none", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await chooseInMenu(page, "Save story");
  const look = async () => {
    await chooseInMenu(page, "Open story");
    await page.getByRole("button", { name: /^More for / }).click();
    await page.getByRole("button", { name: /^Versions of / }).click();
    await page
      .getByRole("button", { name: /^Look at: Saved by you/ })
      .first()
      .click();
  };
  await look();
  await page.getByRole("button", { name: "Restore this version" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await look();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page
    .getByRole("button", { name: /^Look at: Saved by you/ })
    .first()
    .press("Enter");
  await page.getByRole("button", { name: "Restore this version" }).press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const counted = () => uses(sent).filter((use) => /^(story|version)\./.test(use));
  const twice = ["version.restore", "version.restore", "version.save"];
  await expect.poll(counted, { timeout: 30_000 }).toEqual(twice);
  await waitForAll(page);
  expect(counted()).toEqual(twice);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("stamping several scenes at once is one use, and choosing a stamp is none", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  const own = done(addTag(secretStory(), `${SECRET} stamp`, "utility"));
  await open(page, own.story);
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  const cards = page.locator("main [data-scene]");
  await cards.first().click();
  await cards.last().click({ modifiers: ["ControlOrMeta"] });
  await page.getByRole("button", { name: "Stamps", exact: true }).click();
  const sheet = page.getByRole("region", { name: /^Stamps/ });
  await sheet.getByRole("button", { name: own.thing.name, exact: true }).click();
  await expect(sheet).toContainText("put on");
  const stamped = () => uses(sent).filter((use) => use.startsWith("stamp."));
  await expect.poll(stamped, { timeout: 30_000 }).toEqual(["stamp.use"]);
  await sheet.getByRole("button", { name: "CLEAR STAMPS" }).click();
  await sheet.getByRole("button", { name: "Yes, remove all" }).click();
  await expect.poll(stamped, { timeout: 30_000 }).toEqual(["stamp.use", "stamp.use"]);
  // Picking one up and putting it down changes nothing. The window covers the first scene.
  await cards.last().click();
  await sheet.getByRole("button", { name: own.thing.name, exact: true }).click();
  await sheet.getByRole("button", { name: own.thing.name, exact: true }).click();
  await waitForAll(page);
  expect(stamped()).toHaveLength(2);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("keeping an Inspector across tabs is a use, and letting it go isn’t", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await page.locator(".react-flow__node").last().dblclick();
  const options = optionsOf(page, "Idea Inspector");
  const kept = () => uses(sent).filter((use) => use.startsWith("inspector."));
  await chooseIn(options, "Keep across tabs", "click");
  await expect.poll(kept, { timeout: 30_000 }).toEqual(["inspector.keep"]);
  await chooseIn(options, "Keep across tabs");
  await expectOn(options, "Keep across tabs", false);
  await waitForAll(page);
  expect(kept()).toHaveLength(1);
  await chooseIn(options, "Keep across tabs");
  await chooseIn(options, "Keep across tabs", "click");
  await expectOn(options, "Keep across tabs", false);
  await expect.poll(kept, { timeout: 30_000 }).toEqual(["inspector.keep", "inspector.keep"]);
  await waitForAll(page);
  expect(kept()).toHaveLength(2);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("letting an Inspector follow is a use, and what it goes to isn’t", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await page.locator(".react-flow__node").last().dblclick();
  const options = optionsOf(page, "Idea Inspector");
  const followed = () => uses(sent).filter((use) => use.startsWith("inspector."));
  await chooseIn(options, "Follow selection");
  await expect.poll(followed, { timeout: 30_000 }).toEqual(["inspector.follow"]);
  await page.locator(".react-flow__node").first().press("Enter");
  await chooseIn(options, "Follow selection");
  await expectOn(options, "Follow selection", false);
  await waitForAll(page);
  expect(followed()).toHaveLength(1);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("collapsing an Inspector is a use, and opening it again isn’t", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await page.locator(".react-flow__node").last().dblclick();
  await chooseIn(optionsOf(page), "Collapse");
  const collapsed = () => uses(sent).filter((use) => use.startsWith("inspector."));
  await expect.poll(collapsed, { timeout: 30_000 }).toEqual(["inspector.collapse"]);
  await chooseIn(optionsOf(page), "Expand");
  await chooseIn(optionsOf(page), "Collapse", "click");
  await expect.poll(() => collapsed().length, { timeout: 30_000 }).toBe(2);
  await chooseIn(optionsOf(page), "Expand", "click");
  await waitForAll(page);
  expect(collapsed()).toHaveLength(2);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("opening another Inspector on the same thing is a use, and opening the thing isn’t", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await page.locator(".react-flow__node").last().dblclick();
  await chooseIn(optionsOf(page), "Open another Inspector");
  const opened = () => uses(sent).filter((use) => use.startsWith("inspector."));
  await expect.poll(opened, { timeout: 30_000 }).toEqual(["inspector.another"]);
  await chooseIn(optionsOf(page).last(), "Open another Inspector", "click");
  await expect.poll(() => opened().length, { timeout: 30_000 }).toBe(2);
  await waitForAll(page);
  expect(opened()).toHaveLength(2);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("getting info is a use when its window opens, by the menu and by the search", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  const getInfo = async () => {
    await page.getByRole("heading", { level: 1 }).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Get Info", exact: true }).press("Enter");
  };
  const opened = () => uses(sent).filter((use) => use.startsWith("info."));
  await getInfo();
  await expect.poll(opened, { timeout: 30_000 }).toEqual(["info.open"]);
  // It is open already.
  await getInfo();
  await waitForAll(page);
  expect(opened()).toHaveLength(1);
  await page.getByRole("button", { name: "Close Story info", exact: true }).click();
  await page.getByRole("combobox", { name: "Search" }).fill("get info");
  await page.getByRole("option", { name: /^Get Info/ }).click();
  await expect.poll(() => opened().length, { timeout: 30_000 }).toBe(2);
  await waitForAll(page);
  expect(opened()).toHaveLength(2);
  expect(all(sent, "trace_metric")).not.toContain(SECRET);
});

test("each change of where Inspectors open is a use, and restoring isn’t", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await chooseInMenu(page, "System settings");
  await page.getByRole("switch", { name: "Dock new Inspectors" }).press("Space");
  await page.getByRole("radio", { name: "Right", exact: true }).press("ArrowLeft");
  await page.getByRole("switch", { name: "Allow several Inspectors" }).press("Space");
  const settings = () => uses(sent).filter((use) => use.startsWith("settings."));
  const three = ["settings.inspectors", "settings.inspectors", "settings.inspectors"];
  await expect.poll(settings, { timeout: 30_000 }).toEqual(three);
  await page.getByRole("button", { name: "Restore defaults for Inspectors" }).press("Enter");
  await waitForAll(page);
  expect(settings()).toEqual(three);
});

test("downloading from the reminder to save is a use, and so is each turn of its switch", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  await page.clock.install();
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  await choosePlace(page, "Off");
  await page.getByRole("textbox", { name: "Title of the story" }).focus();
  for (let half = 0; half < 20; half++) {
    // oxlint-disable-next-line no-await-in-loop -- one change after another
    await page.keyboard.type("o");
    // oxlint-disable-next-line no-await-in-loop -- as above
    await page.keyboard.press("Enter");
    // oxlint-disable-next-line no-await-in-loop -- as above
    await page.clock.runFor(30_000);
  }
  await message(page, "You have made changes for ten minutes")
    .getByRole("button", { name: /^Download story/ })
    .press("Enter");
  await chooseInMenu(page, "System settings");
  const own = page.getByRole("switch", { name: "Remind me to save" });
  await own.press("Space");
  await own.click();
  const ours = () => uses(sent).filter((use) => use.includes("remind"));
  const three = ["reminder.download", "settings.reminder", "settings.reminder"];
  // With the clock of the test they are only sent as the page hides.
  await waitForAll(page);
  expect(ours()).toEqual(three);
});

test("setting a target is a use, and changing it or taking it away isn’t", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await open(page, secretStory());
  await page.getByRole("tab", { name: "Setup" }).click();
  const target = page.getByRole("textbox", { name: /^Target/ });
  const unit = page.getByRole("combobox", { name: /^Unit of the target/ });
  await target.fill("80000");
  await target.press("Enter");
  await unit.selectOption("minutes");
  await target.fill("90");
  await unit.focus();
  await target.fill("");
  await unit.focus();
  // In the Inspector of a chapter it is one once it is saved.
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  const inspector = page.getByRole("region", { name: "Chapter Inspector" });
  for (const end of ["Cancel", "Save"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await page
      .getByRole("button", { name: /^Menu of / })
      .first()
      .click();
    // oxlint-disable-next-line no-await-in-loop
    await page.getByRole("menuitem", { name: "Chapter Inspector" }).click();
    // oxlint-disable-next-line no-await-in-loop
    await inspector.getByRole("textbox", { name: "Target" }).fill("45");
    // oxlint-disable-next-line no-await-in-loop
    await inspector.getByRole("button", { name: end, exact: true }).click();
  }
  const ours = () => uses(sent).filter((use) => use === "target.set");
  await expect.poll(ours, { timeout: 30_000 }).toHaveLength(2);
  await waitForAll(page);
  expect(ours()).toHaveLength(2);
});

test("showing the tags of a type or a colour is one use, until all show again", async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  const own = secretStory();
  const [tag] = own.tags;
  // With the colours of their types, blue and red.
  await open(page, {
    ...own,
    tags: [
      { ...tag, type: "character", color: null },
      { ...tag, id: "tevent", name: "Another", type: "event", color: null },
    ],
  });
  await page.getByRole("tab", { name: "Tags", exact: true }).click();
  for (const name of [/^Character, /, /^Theme, /, "All types", /^Utility, /])
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await filterBy(page, "Type", name);
  // A colour counts in the same way, and taking a filter off doesn’t.
  await filterBy(page, "Colour", /^Blue, /);
  await filterBy(page, "Colour", /^Red, /);
  await page.getByRole("button", { name: /^Remove filter Colour/ }).click();
  const ours = () => uses(sent).filter((use) => use.startsWith("tags."));
  const three = ["tags.color", "tags.type", "tags.type"];
  await expect.poll(ours, { timeout: 30_000 }).toEqual(three);
  await waitForAll(page);
  expect(ours()).toEqual(three);
});

test("many uses at once all arrive", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const sent = await asPublished(page, baseURL ?? "");
  await expect.poll(() => uses(sent), { timeout: 30_000 }).toEqual(["app.start"]);
  await open(page, secretStory());
  // Sixty in a moment, so that they wait together.
  await page.evaluate(async () => {
    const tabs = [...document.querySelectorAll<HTMLElement>('[role="tab"]')];
    const [ideas, text] = ["Ideas", "Text"].map((name) =>
      tabs.find(({ textContent }) => textContent.trim() === name),
    );
    for (let i = 0; i < 30; i++) {
      for (const tab of [ideas, text]) {
        tab?.click();
        // oxlint-disable-next-line no-await-in-loop -- each tab has to open first
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    }
  });
  const count = (name: string) => uses(sent).filter((each) => each === name).length;
  await expect
    .poll(() => [count("view.ideas"), count("view.text")], { timeout: 30_000 })
    .toEqual([30, 30]);
});
