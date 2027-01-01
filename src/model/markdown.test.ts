// @vitest-environment jsdom
import * as fc from "fast-check";
import { micromark } from "micromark";
import { expect, test } from "vite-plus/test";
import { cleanRichText } from "./cleanRichText.ts";
import { lineToMarkdown, linesToMarkdown, toMarkdown } from "./markdown.ts";

test("formatted text becomes ordinary Markdown", () => {
  expect(
    toMarkdown(
      '<p>She <b>runs</b>, <i>not walks</i>.<br>Then <u>stops</u>.</p><p><mark data-n="n1">Too</mark> <span style="color:#ff0000">late</span> &amp; lost</p>',
    ),
  ).toBe("She **runs**, *not walks*.  \nThen stops.\n\nToo late & lost");
  expect(toMarkdown("<p></p>")).toBe("");
});

test("lists keep their signs and what is nested in them", () => {
  expect(
    toMarkdown(
      "<p>Bring</p><ol><li>shoes<ul><li>glass<br>small</li></ul></li><li></li><li>mice</li></ol>",
    ),
  ).toBe("Bring\n\n1. shoes\n   - glass  \n     small\n2. mice");
});

test("what looks like a sign of Markdown stays as it was typed", () => {
  expect(lineToMarkdown(" # A *star*\n and_so_on ")).toBe("\\# A \\*star\\* and_so_on");
  expect(lineToMarkdown("1. Go")).toBe("1\\. Go");
  expect(lineToMarkdown("Mr. X [sic], 3 < 4 & 5")).toBe("Mr. X [sic], 3 < 4 & 5");
  expect(lineToMarkdown("See [^1] and [1]")).toBe("See \\[^1] and [1]");
  expect(linesToMarkdown("one\r\n\n- two")).toBe("one  \n\\- two");
});

test("a format in the middle of a word or beside a quote isn’t lost", () => {
  expect(toMarkdown("<p>un<i>believ</i>able</p>")).toBe("un*believ*able");
  expect(toMarkdown("<p>so<b>“now”</b>then</p>")).toBe("so<b>“now”</b>then");
  expect(toMarkdown("<p><b>one <i>two</i></b><i> three</i></p>")).toBe("**one *two*** *three*");
  expect(toMarkdown("<p><b> </b> a<b>b</b></p>")).toBe("a**b**");
  // Between two formats an underscore isn’t inside a word any more.
  expect(toMarkdown("<p><i>a</i>_a_<i>a</i></p>")).toBe("*a*\\_a\\_*a*");
});

/** What a reader of Markdown sees, in the elements that Plotty uses. */
function seen(markdown: string): string {
  return micromark(markdown, { allowDangerousHtml: true })
    .replaceAll("strong>", "b>")
    .replaceAll("em>", "i>")
    .replaceAll("<br />", "<br>")
    .replaceAll("&quot;", '"')
    .replace(/\n/g, "");
}

const words = fc
  .array(
    fc.constantFrom(...'ab1 .-+#*_`~[](){}<>&;:!|=\\"“é'.split(""), "amp;", "1. ", "http://a.b"),
  )
  .map((parts) => parts.join(""));
const safe = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

test("any words are read back as they were typed", async () => {
  await fc.assert(
    fc.property(words, (text) => {
      const line = text.replace(/\s+/g, " ").trim();
      expect(seen(lineToMarkdown(text))).toBe(line === "" ? "" : `<p>${safe(line)}</p>`);
    }),
    { numRuns: 1000 },
  );
});

test("any bold and italic words are read back as such", async () => {
  const run = fc
    .tuple(words, fc.constantFrom("", "b", "i", "bi"))
    .map(([text, format]) =>
      format.split("").reduce((inside, name) => `<${name}>${inside}</${name}>`, safe(text)),
    );
  // Each character with its format. Spaces show none.
  const formats = (html: string) => {
    const found: string[] = [];
    let bold = 0;
    let italic = 0;
    for (const part of html.split(/(<[^>]*>|&\w+;|.)/)) {
      if (part === "<b>") bold += 1;
      else if (part === "</b>") bold -= 1;
      else if (part === "<i>") italic += 1;
      else if (part === "</i>") italic -= 1;
      else if (part.trim() !== "" && !/^<./.test(part))
        found.push(`${part}${bold > 0 ? "b" : ""}${italic > 0 ? "i" : ""}`);
    }
    return found;
  };
  await fc.assert(
    fc.property(fc.array(run, { maxLength: 5 }), (runs) => {
      const text = cleanRichText(`<p>${runs.join("")}</p>`);
      expect(formats(seen(toMarkdown(text)))).toEqual(formats(text));
    }),
    { numRuns: 1000 },
  );
});
