import { inflateSync } from "node:zlib";
import { expect, type Page } from "@playwright/test";

/** The only address where Plotty reports. */
const LIVE = "https://plotty.stodge.org/";

/** One thing that was sent, with its kind, such as "event" or "replay_recording". */
export interface Sent {
  readonly kind: string;
  readonly text: string;
}

interface Options {
  readonly ready?: Promise<void>;
  readonly isAllowed?: boolean;
  readonly isWelcomed?: boolean;
}

/**
 * Shows the built page as if it were the published one, and catches what it sends to Sentry, so that
 * nothing gets there. Samples nothing out: every visit is measured and recorded. The part that
 * reports arrives when `ready` does. The author has allowed it, unless `isAllowed` is false, and has
 * had the welcome and no tours, unless `isWelcomed` is false.
 */
export async function asPublished(
  page: Page,
  baseURL: string,
  { ready = Promise.resolve(), isAllowed = true, isWelcomed = true }: Options = {},
): Promise<readonly Sent[]> {
  const sent: Sent[] = [];
  await page.addInitScript(() => {
    // The SDK draws lots for which visits to report.
    Math.random = () => 0.01;
  });
  if (isAllowed) {
    // Only once, so that a choice made on the page is there after a reload.
    await page.addInitScript(() => {
      const key = "plotty.device.diagnostics-and-uses";
      if (localStorage.getItem(key) === null) localStorage.setItem(key, "on");
    });
  }
  if (isWelcomed) {
    await page.addInitScript(() => {
      const key = "plotty.device.tips-closed";
      if (localStorage.getItem(key) === null) localStorage.setItem(key, '["welcome"]');
      // Their messages would lie over what a test clicks.
      localStorage.setItem("plotty.device.tours", "off");
    });
  }
  await page.route(`${LIVE}**`, async (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname.startsWith("/assets/sentry-")) await ready;
    await route.fulfill({ response: await page.request.get(new URL(pathname, baseURL).href) });
  });
  await page.route("https://*.sentry.io/**", async (route) => {
    sent.push(...itemsOf(route.request().postDataBuffer() ?? Buffer.alloc(0)));
    await route.fulfill({ status: 200, json: {} });
  });
  await page.goto(LIVE);
  // On a slow machine a key would otherwise come before the window that it closes.
  const first = isWelcomed ? "New story" : "Welcome to Plotty";
  await expect(page.getByRole("dialog", { name: first })).toBeVisible();
  return sent;
}

/** Takes an envelope apart: a line about it, and then for each item a line and its content. */
function itemsOf(body: Buffer): Sent[] {
  const items: Sent[] = [];
  let at = 0;
  const line = () => {
    const end = body.indexOf("\n", at);
    const found = body.subarray(at, end < 0 ? body.length : end);
    at = end < 0 ? body.length : end + 1;
    return found;
  };
  items.push({ kind: "envelope", text: line().toString() });
  while (at < body.length) {
    const head = headOf(line().toString());
    const content = head.length === undefined ? line() : body.subarray(at, at + head.length);
    if (head.length !== undefined) at += head.length + 1;
    items.push({ kind: head.type ?? "", text: textOf(content) });
  }
  return items;
}

function headOf(line: string): { readonly type?: string; readonly length?: number } {
  const type = /"type":"(\w+)"/.exec(line)?.[1];
  const length = /"length":(\d+)/.exec(line)?.[1];
  return {
    ...(type !== undefined && { type }),
    ...(length !== undefined && { length: Number(length) }),
  };
}

/** A recording is packed, behind a line about it. */
function textOf(content: Buffer): string {
  const split = content.indexOf("\n") + 1;
  const packed = content.subarray(split);
  return split > 0 && packed[0] === 0x78
    ? content.subarray(0, split).toString() + inflateSync(packed).toString()
    : content.toString();
}
