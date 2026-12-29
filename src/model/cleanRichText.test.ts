// @vitest-environment jsdom
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { cleanPastedText, cleanRichText } from "./cleanRichText.ts";
import { toPlainText, toRichText } from "./richText.ts";

test.each([
  ["nothing", "", ""],
  ["loose text", "Hi", "<p>Hi</p>"],
  [
    "a script and a handler",
    '<div onclick="x()">Hi <strong>there</strong><script>y()</script></div>',
    "<p>Hi <b>there</b></p>",
  ],
  ["what is never shown", "<title>a</title><style>b{}</style><p>c</p><!-- d -->", "<p>c</p>"],
  ["unknown elements", '<p><a href="javascript:x()">a</a><blink>b</blink></p>', "<p>ab</p>"],
  ["other names", "<p><strong>a</strong><em>b</em></p>", "<p><b>a</b><i>b</i></p>"],
  ["a heading", "<h2>One <i>two</i></h2>", "<p><b>One <i>two</i></b></p>"],
  ["a block in a block", "<div>a<div>b</div>c</div>", "<p>a</p><p>b</p><p>c</p>"],
  ["blocks with space between", "<div>\n  <p>a</p>\n  <p>b</p>\n</div>", "<p>a</p><p>b</p>"],
  ["an empty paragraph", "<p>a</p><p></p><p>b</p>", "<p>a</p><p></p><p>b</p>"],
  ["no text", "<p> </p><ul><li><br></li></ul>", ""],
  ["a no-break space and a new line", "<p>a&nbsp;b\nc</p>", "<p>a b c</p>"],
  ["several spaces", "<p>a  b </p>", "<p>a  b </p>"],
  ["signs", "<p>&lt;b&gt; &amp;amp; \"'</p>", "<p>&lt;b&gt; &amp;amp; \"'</p>"],
])("cleans %s", (_, html, expected) => {
  expect(cleanRichText(html)).toBe(expected);
});

test.each([
  ['<span style="font-weight:700">a</span>', "<b>a</b>"],
  ['<span style="font-weight:500">a</span>', "a"],
  ['<b style="font-weight:normal">a<span style="font-weight:bold">b</span></b>', "a<b>b</b>"],
  ['<span style="font-style:italic;text-decoration:underline">a</span>', "<i><u>a</u></i>"],
  ['<i>a<span style="font-style:normal">b</span></i>', "<i>a</i>b"],
  ['<span style="color:#B3261E">a</span>', '<span style="color:#b3261e">a</span>'],
  ['<span style="color:rgb(1, 2, 3)">a</span>', '<span style="color:#010203">a</span>'],
  ['<font color="red">a</font>', '<span style="color:#ff0000">a</span>'],
  ['<font color="#0F0">a</font>', '<span style="color:#00ff00">a</span>'],
  ['<font color="constructor">a</font>', "a"],
  ['<span style="color:#333333">a<span style="color:#3b3200">b</span></span>', "ab"],
  [
    '<span style="color:red">a<span style="color:#333">b</span></span>',
    '<span style="color:#ff0000">a</span>b',
  ],
  [
    '<span style="background-color:#ffee00">a</span>',
    '<span style="background-color:#ffee00">a</span>',
  ],
  ['<span style="background-color:white">a</span>', "a"],
  ['<span style="background-color:rgba(0, 0, 0, 0.5)">a</span>', "a"],
  ["<b>a<i>b</i></b><i>c</i>", "<b>a<i>b</i></b><i>c</i>"],
  ["<i><b>a</b></i>", "<b><i>a</i></b>"],
  ["<b>a</b><b>b</b>", "<b>ab</b>"],
  ["<b>a</b><br><b>b<i>c</i></b><br><br><i>d</i><br>", "<b>a<br>b<i>c</i></b><br><br><i>d</i><br>"],
])("reads the look of %s", (html, expected) => {
  expect(cleanRichText(`<p>${html}</p>`)).toBe(`<p>${expected}</p>`);
});

test.each([
  ["<ul><li><p>a</p><p>b</p></li></ul>", "<ul><li>a<br>b</li></ul>"],
  ["<ol>\n<li>a\n<ul>\n<li>b</li></ul>\n</li></ol>", "<ol><li>a <ul><li>b</li></ul></li></ol>"],
  ["<ul><li>a</li><ul><li>b</li></ul></ul>", "<ul><li>a<ul><li>b</li></ul></li></ul>"],
  ["<ul><li>a<ul><li>b</li></ul>c</li></ul>", "<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>"],
  ["<ul>a<div>b</div></ul>", "<ul><li>a<br>b</li></ul>"],
  ["<ul></ul><p>a</p><li>b</li>", "<p>a</p><p>b</p>"],
  ["<p>a</p><ul><li></li><li>b</li></ul>", "<p>a</p><ul><li></li><li>b</li></ul>"],
])("cleans the list %s", (html, expected) => {
  expect(cleanRichText(html)).toBe(expected);
});

test("a row of a table becomes a paragraph", () => {
  const html =
    "<table><tr><td><p>a</p><p>b</p></td><td></td><td>c</td></tr><tr><td><ul><li>d<ol><li>e</li></ol></li></ul></td></tr></table>";
  expect(cleanRichText(html)).toBe("<p>a b c</p><p>d e</p>");
});

test("a passage stays only where passages can have notes, and only with a safe id", () => {
  const html =
    '<p><mark data-n="p1">a<mark data-n="p-2_x">b</mark></mark><mark data-n=\'"x\'>c</mark><mark>d</mark></p>';
  expect(cleanRichText(html)).toBe("<p>abcd</p>");
  expect(cleanRichText(html, { passages: (id) => id })).toBe(
    '<p><mark data-n="p1">a<mark data-n="p-2_x">b</mark></mark>cd</p>',
  );
});

test.each([
  ["<p>\n  a   b\n  <b> c </b> </p>", "<p>a b <b>c</b></p>"],
  ["<p>a <br> b<br></p>", "<p>a<br>b</p>"],
  ["<div>a</div><div><br></div><div>b</div>", "<p>a</p><p></p><p>b</p>"],
  ['a<br class="Apple-interchange-newline">', "<p>a</p>"],
  ["<ul>\n<li> a </li>\n</ul>", "<ul><li>a</li></ul>"],
  ['<p><mark data-n="p1">a</mark></p>', "<p>a</p>"],
  ['<p><span style="background-color:#ffee00">a</span></p>', "<p>a</p>"],
  ['<p><font color="blue">a</font></p>', "<p>a</p>"],
  ['<p><font color="#1565c0">a</font></p>', '<p><span style="color:#1565c0">a</span></p>'],
  ['<p><font color="black">a</font><font color="#ffffff">b</font></p>', "<p>ab</p>"],
])("pasting %s gives %s", (html, expected) => {
  expect(cleanPastedText(html)).toBe(expected);
});

test.each([
  ["<ul><svg>\n<ul><b>a</b></ul></svg></ul>", "<ul><li><ul><li><b>a</b></li></ul></li></ul>"],
  [
    "<ul><li><i>a</i><span> </span><ul><li>b</ul></ul>",
    "<ul><li><i>a</i><ul><li>b</li></ul></li></ul>",
  ],
  ["<ul><li>a <ul><li>b</ul></ul>", "<ul><li>a <ul><li>b</li></ul></li></ul>"],
])("%s has no space of its own before the inner list", (html, expected) => {
  expect(cleanRichText(html)).toBe(expected);
  expect(cleanRichText(expected)).toBe(expected);
});

const inline = "b i u strong em span font mark a br img svg".split(" ");
const block = "p div h1 ul ol li table tr td blockquote script style".split(" ");
const styles = [
  "",
  "color:red",
  "color:#333",
  "font-weight:bold",
  "font-weight:400",
  "background:#ff0",
  "font-style:italic",
];
const { html: anyHtml } = fc.letrec<{ html: string }>((tie) => ({
  html: fc.oneof(
    { maxDepth: 6 },
    fc.oneof(fc.constantFrom("a", " ", "\n", "&nbsp;", "&lt;", "&amp;"), fc.string()),
    fc
      .tuple(
        fc.constantFrom(...inline, ...block),
        fc.constantFrom(...styles),
        fc.array(tie("html"), { maxLength: 4 }),
      )
      .map(
        ([tag, style, inside]) =>
          `<${tag} style="${style}" data-n="n1" onload="x()">${inside.join("")}</${tag}>`,
      ),
  ),
}));

const TAG =
  /<\/?(?:p|b|i|u|ul|ol|li|span|mark)>|<br>|<span style="(?:background-)?color:#[0-9a-f]{6}">|<mark data-n="[\w-]+">/g;

test("whatever the HTML, only the allowed forms are left, and cleaning again changes nothing", async () => {
  await fc.assert(
    fc.property(anyHtml, fc.boolean(), (html, passages) => {
      const rules = passages ? { passages: (id: string) => id } : {};
      const clean = cleanRichText(html, rules);
      expect(clean.replace(TAG, "")).not.toMatch(/[<>\u00a0\n]/);
      expect(cleanRichText(clean, rules)).toBe(clean);
    }),
    { numRuns: 500 },
  );
});

test("plain text comes through as it is", async () => {
  await fc.assert(
    fc.property(fc.array(fc.string({ minLength: 1 })), (lines) => {
      const text = toRichText(lines.join("\n"));
      expect(toPlainText(cleanRichText(text))).toBe(
        toPlainText(text).replace(/[\t\f\u00a0]/g, " "),
      );
    }),
  );
});
