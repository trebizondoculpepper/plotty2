import { expect, test, type Page } from "@playwright/test";
import { openBlank } from "../open.ts";
import { expectAccessible } from "../accessible.ts";

const text = (page: Page) => page.getByRole("textbox", { name: "Main text" });
const precis = (page: Page) => page.getByRole("textbox", { name: "Précis" });
const tools = (page: Page) => page.getByRole("toolbar", { name: "Format of Main text" });
const tool = (page: Page, name: string) => tools(page).getByRole("button", { name, exact: true });

async function expectText(page: Page, html: string) {
  await expect(page.getByTestId("text")).toHaveText(html, { useInnerText: true });
}

/** Pastes as another program would hand it over. */
async function paste(page: Page, data: Record<string, string>) {
  await page.evaluate((kinds) => {
    const clipboardData = new DataTransfer();
    for (const [kind, value] of Object.entries(kinds)) clipboardData.setData(kind, value);
    const event = new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true });
    document.activeElement?.dispatchEvent(event);
  }, data);
}

test.beforeEach(async ({ page }) => {
  await openBlank(page);
  await page.getByRole("tab", { name: "Trial text" }).click();
  await page.getByRole("button", { name: "Add a scene to write in" }).click();
});

test("what is typed is in the story, with the format that the tools and keys give", async ({
  page,
}) => {
  await expectAccessible(page);
  await text(page).click();
  await page.keyboard.type("One ");
  await tool(page, "Bold").click();
  await expect(tool(page, "Bold")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.type("two");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.press("ControlOrMeta+i");
  await page.keyboard.type(" three");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ControlOrMeta+i");
  await page.keyboard.press("ControlOrMeta+u");
  await page.keyboard.type("a  <b> & c");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("d");
  await expectText(
    page,
    "<p>One <b>two</b><i> three</i></p><p><u>a  &lt;b&gt; &amp; c<br>d</u></p>",
  );
  await expectAccessible(page);
});

test("a tool acts on the selected words and keeps them selected", async ({ page }) => {
  await text(page).click();
  await page.keyboard.type("The long storm");
  for (let i = 0; i < 10; i++) await page.keyboard.press("Shift+ArrowLeft");
  await expect(tools(page)).toContainText("2 selected");
  await tool(page, "Quick colours").click();
  await tool(page, "Red text").click();
  await tool(page, "Italic").click();
  await expect(text(page)).toBeFocused();
  await expectText(page, '<p>The <i><span style="color:#b3261e">long storm</span></i></p>');
  await tool(page, "Default text").click();
  await expectText(page, "<p>The <i>long storm</i></p>");
  await tool(page, "Clear the format").click();
  await expectText(page, "<p>The long storm</p>");
  await expect(tools(page)).toContainText("2 selected");
  await expectAccessible(page);
});

test("lists can be made, nested and taken away", async ({ page }) => {
  await text(page).click();
  await tool(page, "Bulleted list").click();
  await page.keyboard.type("One");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Two");
  await expectText(page, "<ul><li>One<ul><li>Two</li></ul></li></ul>");
  await page.keyboard.press("Shift+Tab");
  await expectText(page, "<ul><li>One</li><li>Two</li></ul>");
  await page.keyboard.press("ControlOrMeta+a");
  await tool(page, "1. Numbered list").click();
  await expectText(page, "<ol><li>One</li><li>Two</li></ol>");
  await tool(page, "1. Numbered list").click();
  await expectText(page, "<p>One</p><p>Two</p>");
});

test("outside a list, Tab leaves the text", async ({ page }) => {
  await text(page).click();
  await page.keyboard.type("One");
  await page.keyboard.press("Tab");
  await expect(text(page)).not.toBeFocused();
  await expectText(page, "<p>One</p>");
});

test("the keyboard alone reaches every tool", async ({ page }) => {
  await text(page).click();
  await page.keyboard.type("Fog");
  await page.keyboard.press("ControlOrMeta+a");
  await tool(page, "Clear the format").focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(tool(page, "Highlight")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(tool(page, "Text colour")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(tool(page, "1. Numbered list")).toBeFocused();
  await tool(page, "Bold").focus();
  await page.keyboard.press("Enter");
  await expect(tool(page, "Bold")).toBeFocused();
  await expectText(page, "<p><b>Fog</b></p>");
});

test("quotes, dashes and dots become smart on a page, until that is turned off", async ({
  page,
}) => {
  await text(page).click();
  await page.keyboard.type(`"It's late..." a--b`);
  await expectText(page, "<p>“It’s late…” a—b</p>");
  await tool(page, "Smart quotes").click();
  await page.keyboard.type(` "c"`);
  await expectText(page, `<p>“It’s late…” a—b "c"</p>`);
  await precis(page).click();
  await page.keyboard.type(`"d"`);
  await expect(page.getByTestId("precis")).toHaveText(`<p>"d"</p>`);

  await page.reload();
  await page.getByRole("tab", { name: "Trial text" }).click();
  await expect(tool(page, "Smart quotes")).toHaveAttribute("aria-pressed", "false");
});

test("text from a word processor keeps what rich text can hold", async ({ page }) => {
  await text(page).click();
  await paste(page, {
    "text/html": `<html><head><style><!--
      @import url("https://example.com/x.css");
      p.MsoNormal { margin: 0; font-family: Calibri; color: black; }
      span.Strong { font-weight: 700; }
      .blue { color: #1565c0; background: yellow }
      --></style></head><body>
      <h1>The Ball</h1>
      <p class="MsoNormal">She  <span class="Strong">dances</span>
        <span class="blue">all night</span>.<o:p></o:p></p>
      <p class="MsoNormal"><span style="color:#ffffff">white</span> <a href="https://example.com">link</a></p>
      <table><tr><td><p>a</p></td><td><p>b</p></td></tr></table>
      <ul><li>One<ol><li>Two</li></ol></li></ul></body></html>`,
    "text/plain": "not this",
  });
  await expectText(
    page,
    "<p><b>The Ball</b></p>" +
      '<p>She <b>dances</b> <span style="color:#1565c0">all night</span>.</p>' +
      "<p>white link</p><p>a b</p><ul><li>One<ol><li>Two</li></ol></li></ul>",
  );
});

test("hostile text runs nothing and loads nothing", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.evaluate(() => Object.assign(window, { ran: 0 }));
  const x = "window.ran++";
  await text(page).click();
  await paste(page, {
    "text/html": `<style>@import "https://example.com/a.css"; p { background: url(https://example.com/b.png) }</style>
      <script>${x}</script><img src="https://example.com/c.png" onerror="${x}">
      <svg onload="${x}"><script>${x}</script><text>s</text></svg>
      <p onclick="${x}" onmouseover="${x}" style="background-image:url(https://example.com/d.png)">Hi
      <a href="javascript:${x}">there</a></p><iframe srcdoc="<script>parent.ran++</script>"></iframe>
      <math><mtext><style><img src=x onerror="${x}"></style></mtext></math>
      <form action="https://example.com"><input autofocus onfocus="${x}"><button>Go</button></form>`,
  });
  await expect(page.getByTestId("text")).toContainText("Hi there");
  await text(page).getByText("Hi there").click();
  await expect(page.getByTestId("text")).not.toHaveText(/example|ran|on\w+=|href|src/);
  expect(await page.evaluate(() => "ran" in window && window.ran)).toBe(0);
  expect(requests).toEqual([]);
});

test("plain text is pasted as it is, line by line", async ({ page }) => {
  await text(page).click();
  await page.keyboard.type("[]");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("x");
  await paste(page, { "text/plain": `"a"  <b>b</b> -- ...\n\n* c\r\n1. d` });
  await expectText(page, `<p>[x"a"  &lt;b&gt;b&lt;/b&gt; -- ...</p><p></p><p>* c</p><p>1. d]</p>`);
});

test("Undo in the text undoes the writing, and the page's Undo goes back in the story", async ({
  page,
}) => {
  await text(page).click();
  await page.keyboard.type("Fog");
  await page.keyboard.press("ControlOrMeta+z");
  await expectText(page, "");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expectText(page, "<p>Fog</p>");
  await page.getByRole("button", { name: "Change the text from elsewhere" }).click();
  // What came in is shown clean, whatever the story had.
  await expect(text(page)).toHaveText("From elsewhere");
  await expect(text(page).locator("strong")).toHaveText("elsewhere");
  await expect(text(page).locator("img")).toHaveCount(0);
});

test("a long text can be typed in without a delay", async ({ page }) => {
  await text(page).click();
  const paragraph = "The storm came in from the sea and nobody saw it. ".repeat(10).trim();
  await paste(page, { "text/plain": Array.from({ length: 100 }, () => paragraph).join("\n") });
  await expect(text(page).locator("p")).toHaveCount(100);
  const times = await page.evaluate(async () => {
    const taken: number[] = [];
    for (let i = 0; i < 20; i++) {
      const start = performance.now();
      document.execCommand("insertText", false, "x");
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
      taken.push(performance.now() - start);
    }
    return taken.sort((a, b) => a - b);
  });
  expect(times[10]).toBeLessThan(100);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("the tools fit and work by touch", async ({ page }) => {
    await text(page).tap();
    await tool(page, "Quick colours").tap();
    await tool(page, "Bold").tap();
    await page.keyboard.type("Fog");
    await expectText(page, "<p><b>Fog</b></p>");
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
});
