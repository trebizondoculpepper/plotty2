import type { RichText } from "./story.ts";

/*
 * Formatted and plain text as Markdown. It has no form for underlining and colours, so those are
 * left out and their words stay.
 */

/** A part of a line with one format. */
interface Run {
  readonly text: string;
  readonly bold: boolean;
  readonly italic: boolean;
}

type Line = readonly Run[];

const SIGNS: Readonly<Record<string, string>> = { "&amp;": "&", "&lt;": "<", "&gt;": ">" };
/** Ends a line that isn't the last of its paragraph. */
const BREAK = "  \n";

/** Plain text on one line. Nothing in it is taken for a sign of Markdown. */
export function lineToMarkdown(text: string): string {
  return escaped(text.replace(/\s+/g, " ").trim()).join("");
}

/** Plain text of any number of lines, as one paragraph. */
export function linesToMarkdown(text: string): string {
  return text
    .split(/\r\n|\r|\n/)
    .map(lineToMarkdown)
    .filter((line) => line !== "")
    .join(BREAK);
}

/** Formatted text, with an empty line between its paragraphs and lists. */
export function toMarkdown(text: RichText): string {
  // Clean text has no other "<" than those of its elements.
  const parts = text.split(/(<[^>]*>)/).filter((part) => part !== "");
  const blocks: string[] = [];
  let at = 0;
  let lines: Run[][] = [[]];
  let bold = 0;
  let italic = 0;

  function endParagraph() {
    const paragraph = written(lines);
    if (paragraph !== "") blocks.push(paragraph);
    lines = [[]];
  }

  /** What isn't a list. */
  function read(part: string) {
    if (part === "<b>") bold += 1;
    else if (part === "</b>") bold -= 1;
    else if (part === "<i>") italic += 1;
    else if (part === "</i>") italic -= 1;
    else if (part === "<br>") lines.push([]);
    else if (!part.startsWith("<")) {
      const plain = part
        .replace(/&(?:amp|lt|gt);/g, (sign) => SIGNS[sign])
        .replace(/[ \t\r\n]+/g, " ");
      lines[lines.length - 1].push({ text: plain, bold: bold > 0, italic: italic > 0 });
    }
  }

  /** From its first item to its end. */
  function readList(isNumbered: boolean): string {
    const items: string[] = [];
    let nested: string[] = [];
    for (; at < parts.length; at += 1) {
      const part = parts[at];
      if (part === "</ul>" || part === "</ol>") break;
      if (part === "<li>") {
        lines = [[]];
        nested = [];
      } else if (part === "<ul>" || part === "<ol>") {
        const own = lines;
        at += 1;
        nested.push(readList(part === "<ol>"));
        lines = own;
      } else if (part === "</li>") {
        const sign = isNumbered ? `${items.length + 1}. ` : "- ";
        const all = [written(lines), ...nested].filter((each) => each !== "").join("\n");
        if (all !== "") items.push(sign + all.replaceAll("\n", `\n${" ".repeat(sign.length)}`));
      } else read(part);
    }
    lines = [[]];
    return items.join("\n");
  }

  for (; at < parts.length; at += 1) {
    const part = parts[at];
    if (part === "<ul>" || part === "<ol>") {
      endParagraph();
      at += 1;
      const list = readList(part === "<ol>");
      if (list !== "") blocks.push(list);
    } else if (part === "<p>" || part === "</p>") endParagraph();
    else read(part);
  }
  endParagraph();
  return blocks.join("\n\n");
}

function written(lines: readonly Line[]): string {
  return lines
    .map(writeLine)
    .filter((line) => line !== "")
    .join(BREAK);
}

type Format = "bold" | "italic";
/** The signs of a format, and the elements for where the signs wouldn't be understood. */
const MARKS: Readonly<Record<Format, { readonly sign: string; readonly element: string }>> = {
  bold: { sign: "**", element: "b" },
  italic: { sign: "*", element: "i" },
};

/** Where a format begins, and where it ends. */
interface Span {
  readonly format: Format;
  readonly from: number;
  readonly to: number;
}

function writeLine(runs: Line): string {
  const text = runs.map((run) => run.text).join("");
  const start = text.length - text.replace(/^ +/, "").length;
  const line = text.slice(start).replace(/ +$/, "");
  if (line.trim() === "") return "";
  const bold = spansOf(runs, "bold", line, start);
  const italic = spansOf(runs, "italic", line, start);
  const spans = [...bold, ...italic.flatMap((span) => cutBy(bold, span, line))];
  const signs = escaped(line, new Set(spans.flatMap(({ from, to }) => [from, to])));
  // Signs of two formats side by side, such as "**a***b*", are hard to tell apart.
  const areApart = spans.every(({ to }) => spans.every(({ from }) => from !== to));
  const isClear = areApart && spans.every((span) => isUnderstood(line, span));
  // The longer one is outside, so that they are nested.
  const outerFirst = spans.toSorted((a, b) => b.to - b.from - (a.to - a.from));

  let result = "";
  for (let place = 0; place <= signs.length; place += 1) {
    for (const { format, to } of outerFirst.toReversed()) {
      const { sign, element } = MARKS[format];
      if (to === place) result += isClear ? sign : `</${element}>`;
    }
    for (const { format, from } of outerFirst) {
      const { sign, element } = MARKS[format];
      if (from === place) result += isClear ? sign : `<${element}>`;
    }
    result += signs[place] ?? "";
  }
  return result;
}

/** The parts of an italic span within and beside the bold ones, so that they can be nested. */
function cutBy(bold: readonly Span[], span: Span, line: string): readonly Span[] {
  const isAround = ({ from, to }: Span) => span.from <= from && span.to >= to;
  const edges = bold
    .filter((each) => !isAround(each))
    .flatMap(({ from, to }) => [from, to])
    .filter((edge) => edge > span.from && edge < span.to);
  const cuts = [span.from, ...edges.toSorted((a, b) => a - b), span.to];
  return cuts
    .slice(1)
    .flatMap((to, index) => withoutEdges({ format: "italic", from: cuts[index], to }, line));
}

/** Without the spaces at its edges, where Markdown wouldn't see the signs. */
function withoutEdges({ format, from, to }: Span, line: string): readonly Span[] {
  const words = line.slice(from, to);
  const trimmed = words.trim();
  const first = from + words.length - words.trimStart().length;
  return trimmed === "" ? [] : [{ format, from: first, to: first + trimmed.length }];
}

/** Where the parts of a line with a format are. */
function spansOf(runs: Line, format: Format, line: string, start: number): readonly Span[] {
  const found: { from: number; to: number }[] = [];
  let at = -start;
  for (const run of runs) {
    const end = at + run.text.length;
    const last = found.at(-1);
    if (run[format]) {
      // Only spaces between two parts don't divide them.
      if (last && line.slice(Math.max(0, last.to), Math.max(0, at)).trim() === "") last.to = end;
      else found.push({ from: at, to: end });
    }
    at = end;
  }
  return found.flatMap(({ from, to }) =>
    withoutEdges({ format, from: Math.max(0, from), to: Math.max(0, to) }, line),
  );
}

/** Whether the signs of Markdown can stand there: beside a letter, they need one inside as well. */
function isUnderstood(line: string, { from, to }: Span): boolean {
  const isLetter = (sign: string | undefined) =>
    sign !== undefined && !/[\s\p{P}\p{S}]/u.test(sign);
  const before = Array.from(line.slice(0, from)).at(-1);
  const [first] = line.slice(from, to);
  const last = Array.from(line.slice(from, to)).at(-1);
  const [after] = line.slice(to);
  return (isLetter(first) || !isLetter(before)) && (isLetter(last) || !isLetter(after));
}

/**
 * The characters of a line, with a "\" before those that Markdown would take for a sign. Where a
 * format begins or ends, its own sign comes between two letters.
 */
function escaped(line: string, edges: ReadonlySet<number> = new Set()): string[] {
  const atStart = /^(?:[-+](?= |$)|[-=]+ *$|(?:- *){3,}$|#{1,6}(?= |$)|>|\[[ xX]\] )/.test(line)
    ? 0
    : -1;
  const number = /^\d{1,9}(?=[.)](?: |$))/.exec(line);
  const isTableRow = /^[|:\- ]+$/.test(line);
  return Array.from({ length: line.length }, (_, at) => {
    const sign = line[at];
    const rest = line.slice(at + 1);
    const before = line[at - 1] ?? "";
    const isInWord =
      /[\p{L}\p{N}]$/u.test(before) &&
      /^[\p{L}\p{N}]/u.test(rest) &&
      !edges.has(at) &&
      !edges.has(at + 1);
    const isSign =
      at === atStart ||
      at === number?.[0].length ||
      "\\`*".includes(sign) ||
      (sign === "_" && !isInWord) ||
      (sign === "]" && /^[(:[]/.test(rest)) ||
      // It would be a reference to an endnote.
      (sign === "[" && rest.startsWith("^")) ||
      (sign === "<" && /^[a-z/!?]/i.test(rest)) ||
      (sign === "&" && /^#?\w+;/.test(rest)) ||
      (sign === "~" && (before === "~" || rest.startsWith("~"))) ||
      (sign === "|" && isTableRow);
    return isSign ? `\\${sign}` : sign;
  });
}
