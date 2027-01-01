import { expect, test } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { tabTo } from "./byName.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { openBlank } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { expectTitle, PLOTTY, rename } from "./storyTitle.ts";

test("the built page opens with every file it needs", async ({ page, baseURL }) => {
  const requests: string[] = [];
  const problems: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("requestfailed", (request) => problems.push(`failed: ${request.url()}`));
  page.on("response", (response) => {
    if (!response.ok()) problems.push(`${response.status()}: ${response.url()}`);
  });
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  await page.goto("./", { waitUntil: "networkidle" });

  // Relative, so that the same build works at plotty.stodge.org and under /plotty2/ on github.io.
  for (const url of await page
    .locator("script[src], link[rel=stylesheet], link[rel=icon]")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("src") ?? node.getAttribute("href") ?? ""),
    )) {
    expect(url).toMatch(/^\.\/(assets\/|favicon\.svg$)/);
  }
  await expect(page).toHaveTitle(PLOTTY);
  // The browser's own tab has the icon, which a wrong address would leave out without a word.
  const icon = await page.locator('link[rel="icon"]').evaluate(async (link: HTMLLinkElement) => {
    const picture = new Image();
    picture.src = link.href;
    await picture.decode();
    return new URL(link.href).pathname;
  });
  expect(icon).toMatch(/favicon.*\.svg$/);
  await expect(page.getByRole("heading", { level: 1, name: "Unnamed story" })).toBeVisible();
  expect(problems).toEqual([]);
  // The page, its script and its style sheet at least, and nothing from another site.
  expect(requests.length).toBeGreaterThanOrEqual(3);
  expect(requests.filter((url) => !url.startsWith(baseURL!))).toEqual([]);
});

test("the page names its version and commit", async ({ page }) => {
  await openBlank(page);
  const label = page.locator("small[data-commit]");
  await expect(label.locator("span").last()).toHaveText(/^\d+\.\d+\.(\d+|0-dev)$/);
  await expect(label).toHaveAttribute("data-commit", /.+/);
});

test("the source code opens in a tab of its own, and the story stays", async ({
  page,
  context,
}) => {
  await context.route("https://github.com/**", (route) => route.fulfill({ body: "The source" }));
  await page.setViewportSize({ width: 320, height: 640 });
  await openBlank(page);
  await rename(page, "Not saved yet");
  const link = page.getByRole("link", { name: "Source code (opens in a new tab)" });
  await tabTo(page, link);
  await expect(link).toBeInViewport({ ratio: 1 });
  expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(24);
  const opened = page.waitForEvent("popup");
  await page.keyboard.press("Enter");
  await expect(await opened).toHaveURL("https://github.com/trebizondoculpepper/plotty2");
  await expectTitle(page, "Not saved yet");
  // It is the last stop on the page.
  const stops = page.locator("a[href], button, input, select, textarea, [tabindex='0']");
  expect(
    await link.evaluate((each, all) => all.at(-1) === each, await stops.elementHandles()),
  ).toBe(true);
});

test("the link to the source code can be read and seen with the focus in every skin", async ({
  page,
}) => {
  await openBlank(page);
  const link = page.getByRole("link", { name: "Source code (opens in a new tab)" });
  for (const skin of SKIN_NAMES) {
    // One page has one skin at a time.
    /* oxlint-disable no-await-in-loop */
    await choose(page, skin);
    await tabTo(page, link);
    const ring = await link.evaluate((each) => {
      const { outlineStyle, outlineWidth } = getComputedStyle(each);
      return outlineStyle === "none" ? 0 : Number.parseFloat(outlineWidth);
    });
    expect(ring, skin).toBeGreaterThanOrEqual(2);
    await expectAccessible(page);
    /* oxlint-enable no-await-in-loop */
  }
});

test("no view scrolls the page sideways in a very narrow window", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openScenes(page);
  for (const tab of await page.getByRole("tab").all()) {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    const { content, room } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      room: document.documentElement.clientWidth,
    }));
    expect(content).toBeLessThanOrEqual(room);
  }
});

test("the trial views aren't in the published page", async ({ page }) => {
  await openBlank(page);
  await expect(page.getByRole("tab", { name: "Setup", exact: true })).toBeVisible();
  await expect(page.getByText("Trial")).toHaveCount(0);
});

for (const [width, height] of [
  [390, 844],
  [640, 800],
  [1280, 800],
]) {
  test(`choosing a scene moves nothing on a page ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const story = example();
    const title = "A very long title that goes on and on, ".repeat(6);
    const scenes = story.scenes.map((scene) =>
      scene.id === "ssnow" ? { ...scene, title } : scene,
    );
    await openScenes(page, { ...story, scenes });
    await page.getByRole("button", { name: "Detail", exact: true }).click();
    const top = async () => (await page.getByRole("tablist", { name: "Views" }).boundingBox())?.y;
    const heading = page.getByRole("heading", { name: /Arrival \(2\)/ });
    const place = async () => ((await heading.boundingBox())?.y ?? 0) - ((await top()) ?? 0);
    const before = await place();
    for (const id of ["sash", "ssnow"]) {
      await page.locator(`[data-scene="${id}"]`).evaluate((scene: HTMLElement) => {
        scene.focus({ preventScroll: true });
      });
      await expect(page.locator(`[data-scene="${id}"]`)).toHaveAttribute("aria-current", "true");
      expect(await place()).toBe(before);
    }
  });
}

test("a link to Plotty says what it is before anything runs", async ({ request }) => {
  const text = await (await request.get("./")).text();
  const about =
    "Arrange scenes on a story wheel, follow characters and plot threads, and see how each part fits into the whole.";
  const head = text.slice(0, text.indexOf("</head>"));
  expect(head.match(/<title>.*?<\/title>/gs)).toEqual([`<title>${PLOTTY}</title>`]);
  const fields = [...head.matchAll(/<meta\s+(?:name|property)="([^"]+)"\s+content="([^"]*)"/g)];
  expect(Object.fromEntries(fields.map(([, name, content]) => [name, content]))).toEqual({
    viewport: "width=device-width, initial-scale=1.0",
    description: about,
    "og:type": "website",
    "og:site_name": "Plotty",
    "og:url": "https://plotty.stodge.org/",
    "og:title": PLOTTY,
    "og:description": about,
    "og:image": "https://plotty.stodge.org/social-preview.png",
    "og:image:type": "image/png",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt":
      "Shakespeare’s Julius Caesar in Plotty. A large story wheel has its eighteen scenes in five acts, with “Two speeches” selected. Beside it are the cards of the same scenes, and the thread of Mark Antony, who turns the crowd in that scene.",
    "twitter:card": "summary_large_image",
  });
  expect(head).toContain('<link rel="canonical" href="https://plotty.stodge.org/"');

  // The picture is there, and is what the page says about it. A PNG begins with its size.
  const answer = await request.get("./social-preview.png");
  expect(answer.headers()["content-type"]).toBe("image/png");
  const picture = await answer.body();
  expect([picture.readUInt32BE(16), picture.readUInt32BE(20)]).toEqual([1200, 630]);
});

test("the page is called after the story, and after Plotty without a title", async ({ page }) => {
  await openBlank(page);
  await expectTitle(page, "");
  await rename(page, "The Ball");
  await expectTitle(page, "The Ball");
  await rename(page, "");
  await expectTitle(page, "");
  await expect(page.locator("head title")).toHaveCount(1);
});
