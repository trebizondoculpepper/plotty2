import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectSaid, message } from "./byName.ts";
import { chooseInMenu, expectCan } from "./open.ts";
import { asPublished } from "./reports.ts";
import { rename } from "./storyTitle.ts";

/** Words that only the author, a file or the browser has. */
const PRIVATE = /Zebrine|HeadlessChrome|Mozilla/;
const SWITCH = "plotty.device.diagnostics-and-uses";

const error = (page: Page) => message(page, "The file wasn’t opened");
const named = (within: Locator, name: string) => within.getByRole("button", { name, exact: true });
const text = (within: Locator) => within.getByRole("textbox", { name: "Text of the report" });

async function loadWrong(page: Page) {
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  await (
    await chooser
  ).setFiles({
    name: "Zebrine.story.ts",
    mimeType: "text/plain",
    buffer: Buffer.from("Zebrine is no story"),
  });
  await expect(error(page)).toBeVisible();
}

/** A blank story with a private title, and an error. */
async function failed(page: Page) {
  await page.keyboard.press("Escape");
  await rename(page, "Zebrine");
  await loadWrong(page);
}

/** Every address that is asked for from now on and has to do with Sentry. */
function asked(page: Page): readonly string[] {
  const all: string[] = [];
  page.on("request", (request) => {
    if (/sentry/i.test(request.url())) all.push(request.url());
  });
  return all;
}

test("one report is sent after a preview, and nothing else", async ({ page, baseURL }) => {
  const addresses = asked(page);
  const sent = await asPublished(page, baseURL ?? "", { isAllowed: false });
  await failed(page);
  const report = named(error(page), "Report this bug");

  // Looking at it and cancelling sends nothing.
  await report.press("Enter");
  await expect(report).toBeFocused();
  await expect(report).toHaveAttribute("aria-expanded", "true");
  await expect(error(page)).toContainText(
    "This sends one diagnostic report to Sentry. Automatic telemetry will remain off.",
  );
  await expect(error(page)).toContainText("isn’t a public issue on GitHub");
  await expect(text(error(page))).toHaveAttribute("readonly");
  await expectAccessible(page);
  await named(error(page), "Cancel the report").press("Enter");
  await expect(text(error(page))).toHaveCount(0);
  await expect(report).toBeFocused();
  expect(addresses).toEqual([]);

  await page.setViewportSize({ width: 320, height: 640 });
  await report.press("Enter");
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const shown = await text(error(page)).inputValue();
  expect(shown).toMatch(/^Code: not-a-story\nOperation: open a file\n/);
  expect(shown).toMatch(/\nDeployment: production\n[^]*\nReport number: [\da-f]{32}$/);
  expect(shown).not.toMatch(PRIVATE);

  await named(error(page), "Send report").press("Enter");
  await expectSaid(page, "The report was sent.");
  await expect(error(page).getByText("The report was sent.")).toBeInViewport({ ratio: 1 });
  await expect(report).toBeFocused();
  await expect(named(error(page), "Send report")).toHaveCount(0);
  await expectAccessible(page);

  // Exactly what was shown, and the parts of it by which Sentry sorts.
  expect(sent.map(({ kind }) => kind)).toEqual(["envelope", "event"]);
  const number = shown.slice(-32);
  const version = /Plotty: (\S+),/.exec(shown)?.[1] ?? "";
  const time = Date.parse(/Time: (\S+)/.exec(shown)?.[1] ?? "") / 1000;
  const [code, operation] = ["not-a-story", "open a file"];
  expect(sent[0].text).toBe(JSON.stringify({ event_id: number }));
  expect(JSON.parse(sent[1].text)).toEqual({
    event_id: number,
    timestamp: time,
    platform: "javascript",
    level: "error",
    release: `plotty@${version}`,
    environment: "production",
    message: shown,
    tags: { reported: "by-author", code, operation },
    fingerprint: ["reported-by-author", code, operation],
    sdk: { name: "plotty.report", version, settings: { infer_ip: "never" } },
  });

  // The same failure again is known already.
  await page.setViewportSize({ width: 1280, height: 800 });
  await error(page).getByRole("button", { name: "OK" }).click();
  await loadWrong(page);
  await report.click();
  await expect(error(page)).toContainText("You have sent this report");
  await expect(text(error(page))).toHaveValue(shown);
  await expect(named(error(page), "Send report")).toHaveCount(0);

  // Nothing was switched on by it, neither now nor after a reload, and the story is as it was.
  await expect(page).toHaveTitle("Plotty: Zebrine");
  await expectCan(page, "Undo", true);
  await page.evaluate(() => {
    setTimeout(() => {
      throw new TypeError("Not reported");
    });
  });
  await page.waitForTimeout(6000);
  await page.reload();
  await expect(page).toHaveTitle("Plotty: Zebrine");
  await page.waitForTimeout(1000);
  expect(await page.evaluate((key) => localStorage.getItem(key), SWITCH)).toBeNull();
  expect(addresses.length).toBe(1);
  expect(sent.length).toBe(2);
});

test("a report that didn’t get there says so, and goes again only when it is asked to", async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const sent = await asPublished(page, baseURL ?? "", { isAllowed: false });
  await failed(page);
  const sentry = "https://*.sentry.io/**";
  let tries = 0;
  await page.route(sentry, async (route) => {
    tries += 1;
    // The second one is refused, as when Sentry takes no more.
    await (tries === 1 ? route.abort() : route.fulfill({ status: 429 }));
  });
  await named(error(page), "Report this bug").click();
  const shown = await text(error(page)).inputValue();
  for (const nth of [1, 2]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await named(error(page), "Send report").press("Enter");
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect.poll(() => tries).toBe(nth);
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(error(page).getByText("The report wasn’t sent.")).toBeVisible();
  }
  await expect(named(error(page), "Send report")).toBeFocused();
  await expectAccessible(page);
  await named(error(page), "Copy details").click();
  await expectSaid(page, "Copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(shown);

  // It isn’t kept for when the connection is back.
  await page.unroute(sentry);
  await page.route(sentry, async (route) => {
    sentAgain.push(route.request().postData() ?? "");
    await release;
    await route.fulfill({ status: 200, json: {} });
  });
  const sentAgain: string[] = [];
  let answer = () => {};
  const release = new Promise<void>((resolve) => {
    answer = resolve;
  });
  await page.waitForTimeout(1000);
  expect(sentAgain).toEqual([]);

  // Pressed twice, it goes once, with the number that it had.
  const send = named(error(page), "Send report");
  await send.press("Enter");
  await expect(send).toHaveAttribute("aria-disabled", "true");
  await send.press("Enter");
  await named(error(page), "Cancel the report").press("Enter");
  await expect(text(error(page))).toHaveValue(shown);
  await expect(named(error(page), "Cancel the report")).toBeFocused();
  answer();
  await expectSaid(page, "The report was sent.");
  expect(sentAgain.length).toBe(1);
  expect(sentAgain[0]).toContain(`"event_id":"${shown.slice(-32)}"`);
  expect(sent).toEqual([]);
});

test("an error can be reported from History later, with the number that it had", async ({
  page,
  baseURL,
}) => {
  const sent = await asPublished(page, baseURL ?? "", { isAllowed: false });
  await failed(page);
  await named(error(page), "Report this bug").click();
  const shown = await text(error(page)).inputValue();
  await error(page).getByRole("button", { name: "OK" }).click();
  await page.reload();
  await expect(page).toHaveTitle("Plotty: Zebrine");
  await chooseInMenu(page, "History");
  const row = page
    .getByRole("dialog", { name: "History" })
    .getByRole("listitem")
    .filter({ hasText: "A story couldn’t be opened from a file." });
  await row.getByRole("button", { name: /^Report this bug: A story/ }).press("Enter");
  await expect(row.getByRole("textbox", { name: /^Text of the report/ })).toHaveValue(shown);
  await expectAccessible(page);
  await row.getByRole("button", { name: /^Send report/ }).press("Enter");
  await expectSaid(page, "The report was sent.");
  expect(sent.map(({ kind }) => kind)).toEqual(["envelope", "event"]);
  expect(JSON.parse(sent[1].text)).toMatchObject({ message: shown, event_id: shown.slice(-32) });
});

test("a report that is open shows what was sent of the same failure from History", async ({
  page,
  baseURL,
}) => {
  const sent = await asPublished(page, baseURL ?? "", { isAllowed: false });
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const open = indexedDB.open.bind(indexedDB);
    IDBFactory.prototype.open = (name: string, version?: number) => {
      if (name === "plotty-library") throw new DOMException("No", "QuotaExceededError");
      return open(name, version);
    };
  });
  await rename(page, "Zebrine");
  const trouble = page.getByRole("region", { name: "Autosave problem" });
  await named(trouble, "Report this bug").click();
  const first = await text(trouble).inputValue();
  // The times in the text are whole seconds.
  await page.waitForTimeout(1100);
  await named(trouble, "Try again").click();
  await expect(text(trouble)).toHaveValue(first);

  await chooseInMenu(page, "History");
  const history = page.getByRole("dialog", { name: "History" });
  await history
    .getByRole("button", { name: /^Report this bug/ })
    .first()
    .press("Enter");
  const later = await history.getByRole("textbox", { name: /^Text of the report/ }).inputValue();
  expect(later).not.toBe(first);
  expect(later.slice(-32)).toBe(first.slice(-32));
  await history.getByRole("button", { name: /^Send report/ }).press("Enter");
  await expect.poll(() => sent.length).toBe(2);
  await page.keyboard.press("Escape");
  await expect(history).toHaveCount(0);
  await expect(text(trouble)).toHaveValue(later);
  await expect(trouble).toContainText("You have sent this report.");
  await expect(named(trouble, "Send report")).toHaveCount(0);
});

test("with diagnostics on, it says that they stay on", async ({ page, baseURL }) => {
  const sent = await asPublished(page, baseURL ?? "");
  await failed(page);
  await named(error(page), "Report this bug").click();
  await expect(error(page)).toContainText("Automatic telemetry is on and stays on");
  await named(error(page), "Send report").click();
  await expectSaid(page, "The report was sent.");
  const mine = sent.filter(({ text: all }) => all.includes('"reported":"by-author"'));
  expect(mine.length).toBe(1);
  expect(await page.evaluate((key) => localStorage.getItem(key), SWITCH)).toBe("on");
});
