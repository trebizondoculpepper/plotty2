import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { countWords, fromLines, linesOf, toPlainText, toRichText } from "./richText.ts";

test("each line that says something becomes a paragraph, and signs stay signs", () => {
  expect(toRichText("Fog & <b>rain</b>\r\n\n At sea ")).toBe(
    "<p>Fog &amp; &lt;b&gt;rain&lt;/b&gt;</p><p>At sea</p>",
  );
  expect(toRichText(" \n ")).toBe("");
});

test("plain text keeps the words and the lines, and drops the formatting", () => {
  expect(toPlainText("<p>Fog &amp; <b>rain</b></p><p>At<br>sea</p>")).toBe("Fog & rain\nAt\nsea");
  expect(toPlainText("<ul><li>One</li><li>Two<ol><li>Three</li></ol></li></ul>")).toBe(
    "One\nTwo\nThree",
  );
  expect(toPlainText("")).toBe("");
});

test("plain text comes back the same", () => {
  const text = "Fog & <b>rain</b>\n&lt;p&gt; &amp;amp;";
  expect(toPlainText(toRichText(text))).toBe(text);
});

test("a word is anything without a space in it, whatever its format", () => {
  const count = (text: string) => countWords(text);
  expect(count("")).toBe(0);
  expect(count("<p>Fog — and <b>ra</b>in, twice</p><p>Then<br>sun</p>")).toBe(7);
  expect(count("<ul><li>one</li><li>two</li></ul>")).toBe(2);
});

test("lines become paragraphs and come back, also empty ones", async () => {
  expect(fromLines("Fog & <b>\r\n\n  Rain  \u00a0 now ")).toBe(
    "<p>Fog &amp; &lt;b&gt;</p><p></p><p>Rain now</p>",
  );
  expect(linesOf("<p>Fog &amp; &lt;b&gt;</p><p></p><p>Rain</p>")).toBe("Fog & <b>\n\nRain");
  expect(linesOf("")).toBe("");
  expect(fromLines(" \n ")).toBe("");
  for (const formatted of ["<p><b>Fog</b></p>", "<p>a<br>b</p>", "<ul><li>Fog</li></ul>"]) {
    expect(linesOf(formatted)).toBeNull();
  }
  await fc.assert(
    fc.property(fc.array(fc.string({ unit: "grapheme" })), (lines) => {
      const text = fromLines(lines.join("\n"));
      expect(fromLines(linesOf(text) ?? "")).toBe(text);
    }),
  );
});
