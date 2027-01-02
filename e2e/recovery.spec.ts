import { execFile, spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { chromium, expect, test, type Browser, type Page } from "@playwright/test";
import { addPicture } from "../src/model/pictures.ts";
import { editSynopsis, type Story } from "../src/model/story.ts";
import { addTag } from "../src/model/tags.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { WELCOME } from "../src/state/tours.ts";
import { done } from "../src/testing/done.ts";
import { TOURS } from "../src/tours/tours.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, message } from "./byName.ts";
import { withNotes } from "./jotterNotes.ts";
import {
  cover,
  moveToTrash,
  myStories,
  openFromShelf,
  showMyStories,
  titlesOnShelf,
  trash,
} from "./myStories.ts";
import { chooseInMenu, knowsAutosave, openBlank } from "./open.ts";
import { example } from "./scenes.ts";
import { expectTitle, rename } from "./storyTitle.ts";

// The whole workflow with one story, as the matrix on #815 has it. What is special about a single
// step, such as a browser without room, is tested where that step is.

const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** A made-up story with formatting, links, a note, a tag in a scene and a picture. */
function synthetic(title: string): Story {
  const text = "<p>Ärger, 雪 und <b>fett</b>, <i>schräg</i> 👠</p>";
  const noted = withNotes(editSynopsis(example(), text), { book: text, sash: text });
  const tagged = done(addTag(noted, "Тень", "character"));
  const pictured = done(
    addPicture(tagged.story, tagged.thing.id, { source: "upload", image: PIXEL, name: "影" }),
  ).story;
  return {
    ...pictured,
    title,
    scenes: pictured.scenes.map((scene) =>
      scene.id === "sash"
        ? { ...scene, tags: [{ tag: tagged.thing.id, intensity: 3, role: "Hides" }] }
        : scene,
    ),
  };
}

/** Everything that the page has of the story, as its file has it. */
async function file(page: Page): Promise<string> {
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  const anyway = button(page, "Download anyway");
  const given = await Promise.race([
    download,
    anyway.waitFor({ timeout: 4000 }).then(
      () => anyway.click().then(() => download),
      () => download,
    ),
  ]);
  return readFile(await given.path(), "utf8");
}

async function upload(page: Page, text: string) {
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  const buffer = Buffer.from(text);
  await (await chooser).setFiles({ name: "backup.story.ts", mimeType: "text/plain", buffer });
}

/** Leaves the story only where Plotty kept copies before it had My Stories. */
async function asOlderVersion(page: Page, text: string) {
  await openBlank(page);
  await rename(page, "Cinder");
  await expectAutosaved(page);
  await page.evaluate(async (words) => {
    const result = <Result>(request: IDBRequest<Result>) =>
      new Promise<Result>((resolve, reject) => {
        request.addEventListener("success", () => resolve(request.result));
        request.addEventListener("error", () => reject(request.error ?? new Error("No answer")));
      });
    const storeOf = async (name: string) =>
      (await result(indexedDB.open(name))).transaction("copies", "readwrite").objectStore("copies");
    const now = await storeOf("plotty-library");
    const copies: unknown[] = await result(now.getAll());
    await result(now.clear());
    const copy = Object.assign({}, copies[0], { id: "old", mark: "old-1", file: words });
    await result((await storeOf("plotty")).put(copy));
    sessionStorage.clear();
  }, text);
  await page.reload();
}

const versions = (page: Page) => page.getByRole("dialog", { name: /^Versions of / });

async function restoreVersion(page: Page, title: string, which: RegExp) {
  await showMyStories(page);
  await myStories(page)
    .getByRole("button", { name: new RegExp(`^More for ${title}, `) })
    .click();
  await myStories(page)
    .getByRole("button", { name: new RegExp(`^Versions of ${title}, `) })
    .click();
  await versions(page)
    .getByRole("listitem")
    .filter({ hasText: which })
    .first()
    .getByRole("button", { name: "Look at" })
    .click();
  await button(page, "Restore this version").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test("one story goes from an older version through two tabs, versions, a file and Trash to another browser", async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  test.slow();
  await knowsAutosave(page);
  const first = writeStory(synthetic("Cinder"));

  await test.step("an older copy comes along whole", async () => {
    await asOlderVersion(page, first);
    await expectTitle(page, "Cinder");
    expect(await file(page)).toBe(first);
  });

  await test.step("a tab that is behind takes nothing from the draft", async () => {
    const stale = await context.newPage();
    await stale.goto("./");
    await expectTitle(stale, "Cinder");
    await rename(page, "Draft");
    await expectAutosaved(page);
    await rename(stale, "Stale");
    await expect(message(stale, "changed in another tab too.")).toBeVisible();
    await stale.close();
    await page.reload();
    await expectTitle(page, "Draft");
    expect(await file(page)).toBe(first.replace('title: "Cinder"', 'title: "Draft"'));
    await showMyStories(page);
    await expect(titlesOnShelf(page)).toHaveCount(2);
    await expect(cover(page, "Stale")).toBeVisible();
    await expect(cover(page, "Draft")).toBeVisible();
    await page.keyboard.press("Escape");
  });

  let saved = "";
  let newest = "";
  await test.step("the newest draft opens, and not what was saved", async () => {
    await rename(page, "Saved");
    await chooseInMenu(page, "Save story");
    await expect(message(page, "saved")).toBeVisible();
    saved = await file(page);
    await rename(page, "Newest");
    await expectAutosaved(page);
    newest = await file(page);
    await page.close();
  });

  const again = await context.newPage();
  await again.goto("./");
  await openFromShelf(again, "Newest");
  await expectTitle(again, "Newest");
  expect(await file(again)).toBe(newest);

  await test.step("a version comes back whole, and so does the draft before it", async () => {
    await restoreVersion(again, "Newest", /^Saved by you/);
    await expectTitle(again, "Saved");
    expect(await file(again)).toBe(saved);
    await expectAutosaved(again);
    await again.reload();
    await restoreVersion(again, "Saved", /Kept before another version took its place/);
    await expectTitle(again, "Newest");
    expect(await file(again)).toBe(newest);
    await expectAutosaved(again);
  });

  await test.step("a file takes its place, with a safety copy of what was there", async () => {
    const other = writeStory({ ...example(), title: "Newest" });
    await upload(again, other);
    const conflict = again.getByRole("dialog", { name: /is already in My Stories$/ });
    await conflict.getByRole("radio", { name: /new version/ }).check();
    await conflict.getByRole("button", { name: "Upload" }).click();
    await expect(conflict).toHaveCount(0);
    await expectAutosaved(again);
    expect(await file(again)).toBe(other);
    await again.reload();
    await restoreVersion(again, "Newest", /Kept before another version took its place/);
    expect(await file(again)).toBe(newest);
    await expectAutosaved(again);
  });

  await test.step("it comes back from Trash whole", async () => {
    await openFromShelf(again, "Stale");
    await expectTitle(again, "Stale");
    await showMyStories(again);
    await moveToTrash(again, "Newest");
    await expect(myStories(again).getByRole("button", { name: "Trash (1)" })).toBeVisible();
    await again.reload();
    await showMyStories(again);
    await expect(cover(again, "Newest")).toHaveCount(0);
    await myStories(again).getByRole("button", { name: "Trash (1)" }).click();
    await trash(again)
      .getByRole("button", { name: /^Restore Newest, / })
      .click();
    await again.keyboard.press("Escape");
    await cover(again, "Newest").click();
    await expectTitle(again, "Newest");
    expect(await file(again)).toBe(newest);
  });

  await test.step("its file opens in another browser, and without Plotty", async () => {
    const elsewhere = await browser.newContext({ baseURL });
    const fresh = await elsewhere.newPage();
    await openBlank(fresh);
    await upload(fresh, newest);
    await expectTitle(fresh, "Newest");
    expect(await file(fresh)).toBe(newest);
    await elsewhere.close();

    // It is ordinary TypeScript, so anything that runs that can read it.
    const look = "console.log(JSON.stringify([story.title, story.chapters.length]));";
    const script = ["--input-type=module-typescript", "-e", `${newest}\n${look}`];
    const { stdout } = await promisify(execFile)(process.execPath, script);
    expect(JSON.parse(stdout)).toEqual(["Newest", 3]);
  });
});

/** The author has had the welcome and the guided tours, in a browser that knows nothing else. */
const knowsTours = (page: Page) =>
  page.addInitScript(
    (had) => localStorage.setItem("plotty.device.tips-closed", had),
    JSON.stringify([WELCOME, ...TOURS.flatMap(({ messages }) => messages.map(({ id }) => id))]),
  );

/** A whole browser of its own with this folder, which can be ended without any warning. */
async function startBrowser(folder: string) {
  const args = ["--headless", "--no-sandbox", "--remote-debugging-port=0"];
  // The one that the other tests use, which has no address of its own.
  const server = await chromium.launchServer();
  const program = server.process().spawnfile;
  await server.close();
  const running = spawn(program, [...args, `--user-data-dir=${folder}`]);
  const endpoint = await new Promise<string>((resolve, reject) => {
    let said = "";
    running.stderr.on("data", (words: Buffer) => {
      said += words.toString();
      const found = /DevTools listening on (\S+)/.exec(said);
      if (found) resolve(found[1]);
    });
    running.once("exit", () => reject(new Error(said)));
  });
  const browser: Browser = await chromium.connectOverCDP(endpoint);
  const end = async () => {
    const gone = new Promise((resolve) => running.once("exit", resolve));
    running.kill("SIGKILL");
    await gone;
  };
  const page = await browser.contexts()[0].newPage();
  await knowsTours(page);
  return { page, end };
}

test("a browser that is ended by force has the newest draft and its Undo", async ({ baseURL }) => {
  const folder = test.info().outputPath("profile");
  const before = await startBrowser(folder);
  try {
    await before.page.goto(baseURL ?? "");
    await expect(before.page.getByRole("dialog", { name: "New story" })).toBeVisible();
    await before.page.keyboard.press("Escape");
    await rename(before.page, "Ash");
    // Else both titles are one step of Undo.
    await expectAutosaved(before.page);
    await rename(before.page, "Snow");
    await expectAutosaved(before.page);
  } finally {
    await before.end();
  }
  const after = await startBrowser(folder);
  try {
    await after.page.goto(baseURL ?? "");
    await openFromShelf(after.page, "Snow");
    await expectTitle(after.page, "Snow");
    await chooseInMenu(after.page, "Undo");
    await expectTitle(after.page, "Ash");
  } finally {
    await after.end();
  }
});

test("without a connection the open story is kept and can be downloaded", async ({
  page,
  context,
}) => {
  await knowsAutosave(page);
  await openBlank(page);
  await context.setOffline(true);
  await rename(page, "Ash");
  await expectAutosaved(page);
  await chooseInMenu(page, "Save story");
  await expect(message(page, "saved")).toBeVisible();
  expect(await file(page)).toContain('title: "Ash"');
  await context.setOffline(false);
  await page.reload();
  await expectTitle(page, "Ash");
});

test("when the browser has lost everything, the downloaded file brings the story back", async ({
  page,
  context,
}) => {
  await knowsTours(page);
  await knowsAutosave(page);
  await openBlank(page);
  const text = writeStory(synthetic("Cinder"));
  await upload(page, text);
  await expectTitle(page, "Cinder");
  await expectAutosaved(page);
  const backup = await file(page);
  const { origin } = new URL(page.url());
  await page.goto("about:blank");
  const devtools = await context.newCDPSession(page);
  await devtools.send("Storage.clearDataForOrigin", { origin, storageTypes: "all" });
  await openBlank(page);
  await showMyStories(page);
  await expect(cover(page, "Cinder")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await upload(page, backup);
  await expectTitle(page, "Cinder");
  expect(await file(page)).toBe(text);
});

/** Notes when the page last used a database, so that a test can wait until it has finished. */
async function watchDatabases(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const note = () => Object.assign(globalThis, { usedAt: performance.now() });
    const follow = (given: EventTarget, names: readonly string[]) => {
      note();
      for (const name of names) given.addEventListener(name, note);
    };
    // oxlint-disable-next-line typescript/unbound-method -- called with its own `this` below
    const { open } = IDBFactory.prototype;
    IDBFactory.prototype.open = function (this: IDBFactory, ...given) {
      const request = open.apply(this, given);
      follow(request, ["success", "error"]);
      return request;
    };
    // oxlint-disable-next-line typescript/unbound-method -- called with its own `this` below
    const { transaction } = IDBDatabase.prototype;
    IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...given) {
      const begun = transaction.apply(this, given);
      follow(begun, ["complete", "abort"]);
      return begun;
    };
  });
}

/** Autosave says that all is kept before it has written what can be undone and its log. */
async function expectWritten(page: Page): Promise<void> {
  await expectAutosaved(page);
  await page.waitForFunction(
    () => performance.now() - Number(Reflect.get(globalThis, "usedAt")) > 500,
  );
}

test("a tab that is open when the browser loses everything still has its story", async ({
  page,
  context,
}) => {
  await watchDatabases(page);
  await knowsAutosave(page);
  await openBlank(page);
  const story = synthetic("Cinder");
  await upload(page, writeStory(story));
  await expectTitle(page, "Cinder");
  // Chromium may never answer again when it clears its data in the middle of a write (#976).
  await expectWritten(page);
  const devtools = await context.newCDPSession(page);
  const { origin } = new URL(page.url());
  await devtools.send("Storage.clearDataForOrigin", { origin, storageTypes: "indexeddb" });
  await rename(page, "Ash");
  expect(await file(page)).toBe(writeStory({ ...story, title: "Ash" }));
  await expectAutosaved(page);
  await page.reload();
  await expectTitle(page, "Ash");
  expect(await file(page)).toBe(writeStory({ ...story, title: "Ash" }));
});

test("a story whose picture is missing in the file opens with everything else", async ({
  page,
}) => {
  await openBlank(page);
  const whole = synthetic("Cinder");
  await upload(page, writeStory(whole).replace(PIXEL, ""));
  await expectTitle(page, "Cinder");
  await expect(page.getByRole("alert")).toContainText("1 thing in the file wasn’t right");
  await button(page, "Show details").click();
  await expect(page.getByRole("region", { name: "Messages" })).toContainText(
    /The image of .* isn.t one that the app knows/,
  );
  await button(page, "OK").click();
  expect(await file(page)).toBe(writeStory({ ...whole, pictures: [] }));
});

test.describe("with a finger at 320 pixels", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 700 } });

  test("a version, a replaced story and one in Trash come back", async ({ page }) => {
    await knowsAutosave(page);
    await openBlank(page);
    await rename(page, "Ash");
    await button(page, "Menu").tap();
    await page.getByRole("menuitem", { name: "Save story" }).tap();
    await expect(message(page, "saved")).toBeVisible();
    await upload(page, writeStory({ ...example(), title: "Ash" }));
    const conflict = page.getByRole("dialog", { name: /is already in My Stories$/ });
    await conflict.getByRole("radio", { name: /new version/ }).tap();
    await conflict.getByRole("button", { name: "Upload" }).tap();
    await expect(conflict).toHaveCount(0);
    await expectAutosaved(page);
    const replaced = await file(page);

    const more = myStories(page).getByRole("button", { name: /^More for Ash, / });
    await showMyStories(page);
    await more.tap();
    await myStories(page)
      .getByRole("button", { name: /^Versions of Ash, / })
      .tap();
    await versions(page)
      .getByRole("listitem")
      .filter({ hasText: "Kept before another version took its place" })
      .getByRole("button", { name: "Look at" })
      .tap();
    await button(page, "Restore this version").tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectAutosaved(page);
    expect(await file(page)).not.toBe(replaced);

    await showMyStories(page);
    await more.tap();
    await myStories(page)
      .getByRole("button", { name: /^Move to Trash: Ash, / })
      .tap();
    await myStories(page).getByRole("button", { name: "Trash (1)" }).tap();
    await trash(page)
      .getByRole("button", { name: /^Restore Ash, / })
      .tap();
    await page.keyboard.press("Escape");
    await cover(page, "Ash").tap();
    await expectTitle(page, "Ash");
  });
});
