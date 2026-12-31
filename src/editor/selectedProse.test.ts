// @vitest-environment jsdom
import { createDocument, Editor, getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import * as fc from "fast-check";
import { afterEach, expect, test } from "vite-plus/test";
import { cleanRichText } from "../model/cleanRichText.ts";
import { toPlainText } from "../model/richText.ts";
import { extensions } from "./extensions.ts";
import { selectedProse } from "./selectedProse.ts";

let editor: Editor | null = null;
afterEach(() => editor?.destroy());

/** Selects from the first "[" to the "]" in a text, which aren't part of it. */
function cut(marked: string, notes: readonly string[] = []) {
  editor?.destroy();
  editor = new Editor({
    extensions: extensions(""),
    content: marked,
    parseOptions: { preserveWhitespace: "full" },
  });
  const at = (sign: string) => {
    let found = -1;
    editor?.state.doc.descendants((node, from) => {
      const index = node.text?.indexOf(sign) ?? -1;
      if (index >= 0) found = from + index;
    });
    return found;
  };
  const to = at("]");
  editor.view.dispatch(editor.state.tr.delete(to, to + 1));
  const from = at("[");
  editor.view.dispatch(editor.state.tr.delete(from, from + 1));
  editor.commands.setTextSelection({ from, to: to - 1 });
  return selectedProse(editor, (id) => notes.includes(id));
}

/** What is moved, and what stays. */
function parts(marked: string, notes: readonly string[] = []) {
  const found = cut(marked, notes);
  if (!found || !("prose" in found)) throw new Error("nothing was cut");
  return [found.prose.moved, found.prose.rest];
}

test.each([
  ["words in a line", "<p>The [clock] struck.</p>", "<p>clock</p>", "<p>The struck.</p>"],
  ["with the space", "<p>The[ clock ]struck.</p>", "<p>clock</p>", "<p>The struck.</p>"],
  ["the first words", "<p>[The clock] struck.</p>", "<p>The clock</p>", "<p>struck.</p>"],
  ["the last words", "<p>The clock [struck.]</p>", "<p>struck.</p>", "<p>The clock</p>"],
  ["half a word", "<p>The cl[ock] struck.</p>", "<p>ock</p>", "<p>The cl struck.</p>"],
  [
    "a format",
    "<p>The <b>loud [clo</b>ck] struck.</p>",
    "<p><b>clo</b>ck</p>",
    "<p>The <b>loud </b>struck.</p>",
  ],
  [
    "a whole paragraph",
    "<p>One</p><p>[Two]</p><p>Three</p>",
    "<p>Two</p>",
    "<p>One</p><p>Three</p>",
  ],
  [
    "a paragraph with line breaks at its ends",
    "<p><br>[Alpha]<br></p><p>Beta</p>",
    "<p><br>Alpha<br></p>",
    "<p>Beta</p>",
  ],
  ["a line between others", "<p>One<br>[two]<br>three</p>", "<p>two</p>", "<p>One<br>three</p>"],
  ["the last line", "<p>One<br><br>[two]</p>", "<p>two</p>", "<p>One<br></p>"],
  ["the end of a line", "<p>One [two]<br>three</p>", "<p>two</p>", "<p>One<br>three</p>"],
  ["the start of a line", "<p>One<br>[two] three</p>", "<p>two</p>", "<p>One<br>three</p>"],
  ["everything", "<p>[One</p><p>Two]</p>", "<p>One</p><p>Two</p>", ""],
  [
    "a blank paragraph between",
    "<p>[One</p><p></p><p>Two]</p><p>Three</p>",
    "<p>One</p><p></p><p>Two</p>",
    "<p>Three</p>",
  ],
  [
    "parts of two paragraphs, which don't grow together",
    "<p>One two[ three</p><p>Middle</p><p>four] five six</p>",
    "<p>three</p><p>Middle</p><p>four</p>",
    "<p>One two</p><p>five six</p>",
  ],
  ["up to the start of the next paragraph", "<p>[One</p><p>]Two</p>", "<p>One</p>", "<p>Two</p>"],
  [
    "items of a list",
    "<ol><li>One</li><li>[Two</li><li>Three]</li><li>Four</li></ol>",
    "<ol><li>Two</li><li>Three</li></ol>",
    "<ol><li>One</li><li>Four</li></ol>",
  ],
  [
    "one item",
    "<ul><li>One</li><li>[Two]</li></ul>",
    "<ul><li>Two</li></ul>",
    "<ul><li>One</li></ul>",
  ],
  ["the only item", "<ul><li>[One]</li></ul><p>Two</p>", "<ul><li>One</li></ul>", "<p>Two</p>"],
  [
    "words of an item",
    "<ul><li>One [two] three</li></ul>",
    "<p>two</p>",
    "<ul><li>One three</li></ul>",
  ],
  [
    "from a list into a paragraph",
    "<ul><li>One</li><li>Two [three</li></ul><p>Four] five</p>",
    "<ul><li>three</li></ul><p>Four</p>",
    "<ul><li>One</li><li>Two</li></ul><p>five</p>",
  ],
  [
    "a list inside an item",
    "<ul><li>One<ul><li>[Two]</li></ul></li></ul>",
    "<ul><li>Two</li></ul>",
    "<ul><li>One</li></ul>",
  ],
  [
    "an item whose list stays",
    "<ul><li>[One]<ul><li>Two</li></ul></li></ul>",
    "<ul><li>One</li></ul>",
    "<ul><li><ul><li>Two</li></ul></li></ul>",
  ],
])("%s", (_what, marked, moved, rest) => {
  expect(parts(marked)).toEqual([moved, rest]);
});

test("without a word there is nothing to move", () => {
  expect(cut("<p>One[ ]two</p>")).toBeNull();
  expect(cut("<p>One</p><p>[</p><p>]</p>")).toBeNull();
});

test("of words that repeat, the selected ones are moved", () => {
  expect(parts("<p>no no <b>[no]</b> no</p>")).toEqual(["<p><b>no</b></p>", "<p>no no no</p>"]);
});

test("it is known whether other words stand before and after, and blank lines are none", () => {
  const sides = (hasBefore: boolean, hasAfter: boolean) => ({ prose: { hasBefore, hasAfter } });
  expect(cut("<p></p><p>[One] two</p>")).toMatchObject(sides(false, true));
  expect(cut("<p>One</p><p>[two] </p><p></p>")).toMatchObject(sides(true, false));
  expect(cut("<p>One [two] three</p>")).toMatchObject(sides(true, true));
  expect(cut("<p>[One]</p>")).toMatchObject(sides(false, false));
});

test("a note goes along whole, or the selection is refused", () => {
  const mark = (words: string) => `<mark data-n="n1">${words}</mark>`;
  const whole = cut(`<p>The [old ${mark("clock")}] struck</p>`, ["n1"]);
  expect(whole).toMatchObject({
    prose: { moved: `<p>old ${mark("clock")}</p>`, rest: "<p>The struck</p>", notes: ["n1"] },
  });
  const beside = cut(`<p>The [old] ${mark("clock")} struck</p>`, ["n1"]);
  expect(beside).toMatchObject({
    prose: { notes: [], rest: `<p>The ${mark("clock")} struck</p>` },
  });
  for (const text of [
    `<p>The ${mark("old [clock")}] struck</p>`,
    `<p>The ${mark("o[l]d")}</p>`,
    // One highlight in two paragraphs, because the author has split the first.
    `<p>[The ${mark("old")}]</p><p>${mark("clock")}</p>`,
  ])
    expect(cut(text, ["n1"])).toEqual({ cutsThrough: "n1" });
  // What only looks like a highlight is no reason to refuse.
  expect(cut(`<p>The ${mark("o[l]d")}</p>`)).toMatchObject({ prose: { notes: [] } });
});

test("every letter is moved or stays, once and in its order", async () => {
  const words = fc.stringMatching(/^[a-c |]{0,6}$/).map((text) => text.replaceAll("|", "<br>"));
  const paragraph = words.map((text) => `<p>${text}</p>`);
  const item = fc
    .tuple(words, fc.option(words))
    .map(
      ([text, inner]) => `<li>${text}${inner === null ? "" : `<ul><li>${inner}</li></ul>`}</li>`,
    );
  const list = fc
    .array(item, { minLength: 1, maxLength: 3 })
    .map((all) => `<ol>${all.join("")}</ol>`);
  const letters = (text: string) => toPlainText(text).replace(/\s/g, "");
  // Without an editor for each text, since most of the time went into making those.
  const schema = getSchema(extensions(""));
  await fc.assert(
    fc.property(
      fc.array(fc.oneof(paragraph, list), { minLength: 1, maxLength: 4 }),
      fc.nat(),
      fc.nat(),
      (blocks, a, b) => {
        const doc = createDocument(cleanRichText(blocks.join("")), schema, {
          preserveWhitespace: "full",
        });
        const { size } = doc.content;
        const [from, to] = [a % (size + 1), b % (size + 1)].sort((one, other) => one - other);
        const range = TextSelection.between(doc.resolve(from), doc.resolve(to));
        const state = EditorState.create({ doc, selection: range });
        const all = (one: number, other: number) =>
          doc.textBetween(one, other, " ", " ").replace(/\s/g, "");
        const found = selectedProse({ state, schema }, () => false);
        if (!found) {
          expect(all(range.from, range.to)).toBe("");
          return;
        }
        if (!("prose" in found)) throw new Error("no note is there");
        const { prose } = found;
        expect(letters(prose.moved)).toBe(all(range.from, range.to));
        expect(letters(prose.rest)).toBe(all(0, range.from) + all(range.to, size));
        // Both are as clean as what the story keeps.
        expect(cleanRichText(prose.moved)).toBe(prose.moved);
        expect(cleanRichText(prose.rest)).toBe(prose.rest);
      },
    ),
    { numRuns: 500 },
  );
});
