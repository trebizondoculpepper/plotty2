import type { Color, RichText } from "./story.ts";

/** How some words look. Everything else that HTML can do to them is dropped. */
interface Look {
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
  readonly color: Color | null;
  readonly highlight: Color | null;
  /** The ids of the ideas that are about these words. */
  readonly passages: readonly string[];
}

interface Piece {
  /** null is a line break. */
  readonly text: string | null;
  readonly look: Look;
}

interface List {
  readonly tag: "ul" | "ol";
  readonly items: Item[];
}

interface Item {
  readonly pieces: Piece[];
  readonly lists: List[];
}

type Block = { readonly tag: "p"; readonly pieces: readonly Piece[] } | List;

interface Rules {
  /** Text from somewhere else: spaces are as a browser shows them, and less is kept. */
  readonly pasted: boolean;
  /** The id that a passage gets, or null for one that is no passage here. */
  readonly passages: (id: string) => string | null;
}

/** Where the reader puts what it finds. */
interface Sink {
  readonly add: (piece: Piece) => void;
  /** Ends a paragraph. An empty one stays only when it was meant to be there. */
  readonly end: (meant?: boolean) => void;
  readonly list: (list: List) => void;
}

const PLAIN: Look = {
  bold: false,
  italic: false,
  underline: false,
  color: null,
  highlight: null,
  passages: [],
};

const NO_PASSAGES = () => null;

const GONE = new Set(["script", "style", "meta", "head", "title", "link", "template"]);
const HEADINGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);
const BLOCKS = new Set(
  "p div blockquote section article header footer main aside nav address pre figure figcaption dl dt dd hr form fieldset details summary center table caption thead tbody tfoot tr td th ul ol li"
    .split(" ")
    .concat(...HEADINGS),
);

/** The editor's own colours for text, which are no choice of the author. */
const DEFAULT_COLORS: readonly string[] = ["#333333", "#3b3200"];

/** The names that word processors use. */
const NAMED_COLORS: Readonly<Record<string, Color>> = {
  black: "#000000",
  silver: "#c0c0c0",
  gray: "#808080",
  grey: "#808080",
  white: "#ffffff",
  maroon: "#800000",
  red: "#ff0000",
  purple: "#800080",
  fuchsia: "#ff00ff",
  magenta: "#ff00ff",
  green: "#008000",
  lime: "#00ff00",
  olive: "#808000",
  yellow: "#ffff00",
  navy: "#000080",
  blue: "#0000ff",
  teal: "#008080",
  aqua: "#00ffff",
  cyan: "#00ffff",
  orange: "#ffa500",
};

/**
 * Reduces any HTML to the forms of rich text in the specification, always written the same way.
 * Nothing in it is run or loaded, and what is clean already doesn't change.
 */
export function cleanRichText(
  html: string,
  { passages = NO_PASSAGES }: Partial<Pick<Rules, "passages">> = {},
): RichText {
  return write(read(parse(html), { pasted: false, passages }));
}

/** Cleans HTML that comes from somewhere else, such as a word processor. */
export function cleanPastedText(html: string): RichText {
  const body = parse(html);
  applyStyleSheets(body.ownerDocument);
  return write(read(body, { pasted: true, passages: NO_PASSAGES }));
}

function parse(html: string): HTMLElement {
  // A document of this kind has no window, so it runs no scripts and loads no pictures.
  return new DOMParser().parseFromString(html, "text/html").body;
}

/** Copies the style sheets in the document into the elements, where the reader looks. */
function applyStyleSheets(page: Document): void {
  for (const { textContent } of [...page.querySelectorAll("style")].reverse()) {
    const sheet = new CSSStyleSheet();
    // Word hides its styles in a comment. This also leaves out any @import.
    sheet.replaceSync(textContent.replace(/<!--|-->/g, ""));
    for (const rule of [...sheet.cssRules].reverse()) {
      if (rule instanceof CSSStyleRule) applyRule(page, rule);
    }
  }
}

function applyRule(page: Document, { selectorText, style }: CSSStyleRule): void {
  for (const element of page.querySelectorAll(selectorText)) {
    if (!(element instanceof HTMLElement)) continue;
    for (const name of style) {
      // Later rules and the element's own style came first.
      if (element.style.getPropertyValue(name) === "") {
        element.style.setProperty(name, style.getPropertyValue(name));
      }
    }
  }
}

function read(body: HTMLElement, rules: Rules): readonly Block[] {
  const blocks: Block[] = [];
  let pieces: Piece[] = [];
  const sink: Sink = {
    add: (piece) => pieces.push(piece),
    end(meant = false) {
      if (meant || pieces.length > 0) {
        blocks.push({ tag: "p", pieces: rules.pasted ? tidy(pieces) : pieces });
      }
      pieces = [];
    },
    list(list) {
      sink.end();
      blocks.push(list);
    },
  };
  let count = -1;
  readInside(body, PLAIN, rules, {
    ...sink,
    end(meant = false) {
      // The end of an outer paragraph, after an inner one, is no paragraph of its own.
      sink.end(meant && blocks.length === count);
      count = blocks.length;
    },
  });
  sink.end();
  return blocks;
}

function readInside(parent: Element, look: Look, rules: Rules, sink: Sink): void {
  for (const node of parent.childNodes) {
    if (node instanceof Text) {
      if (isLayout(node)) continue;
      const text = node.data.replace(/[\u00a0\t\r\n\f]/g, " ");
      if (text !== "") sink.add({ text, look });
    } else if (node instanceof Element && !GONE.has(node.localName)) {
      readElement(node, look, rules, sink);
    }
  }
}

function readElement(element: Element, around: Look, rules: Rules, sink: Sink): void {
  const name = element.localName;
  if (name === "br") {
    // Chrome adds one of these after what is copied.
    if (!element.classList.contains("Apple-interchange-newline")) {
      sink.add({ text: null, look: around });
    }
    return;
  }
  const look = lookOf(element, around, rules);
  if (name === "ul" || name === "ol") {
    const list = readList(element, name, look, rules);
    if (list.items.length > 0) sink.list(list);
    return;
  }
  if (!BLOCKS.has(name)) {
    readInside(element, look, rules, sink);
    return;
  }
  sink.end();
  readInside(element, look, rules, name === "tr" ? rowOf(sink) : sink);
  sink.end(name === "p" || HEADINGS.has(name));
}

function readList(element: Element, tag: "ul" | "ol", look: Look, rules: Rules): List {
  const items: Item[] = [];
  let broken = false;
  const newItem = () => {
    items.push({ pieces: [], lists: [] });
    broken = false;
  };
  const sink: Sink = {
    add(piece) {
      // What follows a list inside an item can't go before it, so it is an item of its own.
      if (items.length === 0 || items[items.length - 1].lists.length > 0) newItem();
      const { pieces } = items[items.length - 1];
      if (broken && pieces.length > 0) pieces.push({ text: null, look: PLAIN });
      broken = false;
      pieces.push(piece);
    },
    end() {
      broken = true;
    },
    list(list) {
      if (items.length === 0) newItem();
      items[items.length - 1].lists.push(list);
    },
  };
  for (const child of element.childNodes) {
    if (child instanceof Element && child.localName === "li") {
      newItem();
      readInside(child, lookOf(child, look, rules), rules, sink);
    } else if (child instanceof Element && !GONE.has(child.localName)) {
      readElement(child, look, rules, sink);
    } else if (child instanceof Text && child.data.trim() !== "") {
      newItem();
      sink.add({ text: child.data.replace(/\s/g, " "), look });
    }
  }
  if (!rules.pasted) {
    return {
      tag,
      items: items.map(({ pieces, lists }) => ({
        pieces: lists.length > 0 ? withoutLayout(pieces) : pieces,
        lists,
      })),
    };
  }
  return { tag, items: items.map(({ pieces, lists }) => ({ pieces: tidy(pieces), lists })) };
}

/** Before a list inside an item, spaces at either end of the words would be read as layout. */
function withoutLayout(pieces: readonly Piece[]): Piece[] {
  const isWritten = ({ text, look }: Piece) => text === null || tagsOf(look).length > 0;
  const isEmpty = (run: readonly Piece[]) => run.every(({ text }) => text?.trim() === "");
  const from = pieces.findIndex(isWritten);
  const first = from < 0 ? pieces.length : from;
  const kept = pieces.slice(isEmpty(pieces.slice(0, first)) ? first : 0);
  const to = kept.findLastIndex(isWritten) + 1;
  return kept.slice(0, isEmpty(kept.slice(to)) ? to : undefined);
}

/** A row of a table is one paragraph, with a space between its cells. */
function rowOf(sink: Sink): Sink {
  let apart = false;
  let empty = true;
  return {
    add(piece) {
      if (apart && !empty) sink.add({ text: " ", look: PLAIN });
      apart = false;
      empty = false;
      sink.add(piece);
    },
    end() {
      apart = true;
    },
    list({ items }) {
      for (const { pieces, lists } of items) {
        this.end();
        for (const piece of pieces) this.add(piece);
        for (const list of lists) this.list(list);
      }
      this.end();
    },
  };
}

function isBlock(node: Node): boolean {
  return node instanceof Element && BLOCKS.has(node.localName);
}

/** Whether a text is only the space between two elements in the source. */
function isLayout(text: Text): boolean {
  if (/[^ \t\r\n\f]/.test(text.data)) return false;
  const { previousSibling: before, nextSibling: after, parentNode: parent } = text;
  if (before && after && !isBlock(before) && !isBlock(after)) return false;
  return parent !== null && [...parent.childNodes].some(isBlock);
}

function lookOf(element: Element, around: Look, rules: Rules): Look {
  const name = element.localName;
  let { bold, italic, underline, color, highlight, passages } = around;
  if (name === "b" || name === "strong" || HEADINGS.has(name)) bold = true;
  if (name === "i" || name === "em") italic = true;
  if (name === "u") underline = true;
  if (name === "font") color = readColor(element.getAttribute("color") ?? "", color, rules);
  if (name === "mark") {
    const written = element.getAttribute("data-n") ?? "";
    const id = /^[\w-]+$/.test(written) ? rules.passages(written) : null;
    if (id !== null && !passages.includes(id)) passages = [...passages, id];
  }
  if (element instanceof HTMLElement) {
    const { style } = element;
    if (style.fontWeight !== "") bold = isBold(style.fontWeight, bold);
    if (style.fontStyle !== "") italic = /italic|oblique/.test(style.fontStyle);
    const decoration = `${style.textDecorationLine} ${style.textDecoration}`;
    if (decoration.includes("underline")) underline = true;
    else if (decoration.includes("none") && name === "u") underline = around.underline;
    color = readColor(style.color, color, rules);
    if (!rules.pasted) {
      const behind = toHex(style.backgroundColor);
      if (behind) highlight = behind === "#ffffff" ? null : behind;
    }
  }
  return { bold, italic, underline, color, highlight, passages };
}

function isBold(weight: string, around: boolean): boolean {
  if (weight === "bold" || weight === "bolder") return true;
  if (weight === "normal" || weight === "lighter") return false;
  return /^\d/.test(weight) ? Number.parseFloat(weight) >= 600 : around;
}

/** The colour of some text, or null for that of the page. */
function readColor(css: string, around: Color | null, { pasted }: Rules): Color | null {
  const color = toHex(css);
  if (color === null) return around;
  if (DEFAULT_COLORS.includes(color)) return null;
  if (!pasted) return color;
  const lightness = lightnessOf(color);
  return lightness > 45 && lightness < 225 ? color : null;
}

/** From 0 to 255, as an eye sees it. */
function lightnessOf(color: Color): number {
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
  return (299 * red + 587 * green + 114 * blue) / 1000;
}

/** null for what isn't a colour, isn't solid, or has a name that isn't known. */
function toHex(css: string): Color | null {
  const word = css.trim().toLowerCase();
  if (Object.hasOwn(NAMED_COLORS, word)) return NAMED_COLORS[word];
  if (/^#[0-9a-f]{6}$/.test(word)) return `#${word.slice(1)}`;
  if (/^#[0-9a-f]{3}$/.test(word)) return `#${word.slice(1).replace(/./g, "$&$&")}`;
  const parts = /^rgb\((\d+), ?(\d+), ?(\d+)\)$/.exec(word);
  if (!parts) return null;
  const hex = parts.slice(1).map((part) => Math.min(255, Number(part)).toString(16));
  return `#${hex.map((part) => part.padStart(2, "0")).join("")}`;
}

/** Spaces as a browser shows them, and no line break at the end, which nobody sees. */
function tidy(pieces: readonly Piece[]): Piece[] {
  const kept: Piece[] = [];
  let spaced = true;
  for (const { text, look } of pieces) {
    if (text === null) {
      trimEnd(kept);
      kept.push({ text, look });
      spaced = true;
      continue;
    }
    const words = text.replace(/ +/g, " ").slice(spaced && text.startsWith(" ") ? 1 : 0);
    if (words === "") continue;
    kept.push({ text: words, look });
    spaced = words.endsWith(" ");
  }
  if (kept.at(-1)?.text === null) kept.pop();
  trimEnd(kept);
  return kept;
}

function trimEnd(pieces: Piece[]): void {
  const last = pieces.at(-1);
  if (!last?.text?.endsWith(" ")) return;
  pieces.pop();
  const text = last.text.slice(0, -1);
  if (text !== "") pieces.push({ ...last, text });
}

function write(blocks: readonly Block[]): RichText {
  return blocks.some(hasText) ? blocks.map(writeBlock).join("") : "";
}

function hasText(block: Block | Item): boolean {
  if ("items" in block) return block.items.some(hasText);
  return (
    block.pieces.some(({ text }) => text !== null && text.trim() !== "") ||
    ("lists" in block && block.lists.some(hasText))
  );
}

function writeBlock(block: Block): string {
  if (block.tag === "p") return `<p>${writePieces(block.pieces)}</p>`;
  const items = block.items.map(
    ({ pieces, lists }) => `<li>${writePieces(pieces)}${lists.map(writeBlock).join("")}</li>`,
  );
  return `<${block.tag}>${items.join("")}</${block.tag}>`;
}

function writePieces(pieces: readonly Piece[]): string {
  let html = "";
  let open: readonly string[] = [];
  const closeTo = (depth: number) => {
    for (const tag of open.slice(depth).reverse()) html += `</${/\w+/.exec(tag)?.[0]}>`;
    open = open.slice(0, depth);
  };
  pieces.forEach(({ text, look }, i) => {
    // A line break looks like nothing, so it goes inside whatever its two sides share.
    const words = text === null ? pieces.slice(i).find((piece) => piece.text !== null) : { look };
    const tags = words ? tagsOf(words.look) : [];
    const same = tags.findIndex((tag, depth) => tag !== open[depth]);
    closeTo(same < 0 ? tags.length : same);
    if (text === null) {
      html += "<br>";
      return;
    }
    html += tags.slice(open.length).join("") + escapeText(text);
    open = tags;
  });
  closeTo(0);
  return html;
}

/** Always in this order, so that the same look is always written the same way. */
function tagsOf({ passages, bold, italic, underline, color, highlight }: Look): readonly string[] {
  return [
    ...passages.map((id) => `<mark data-n="${id}">`),
    ...(bold ? ["<b>"] : []),
    ...(italic ? ["<i>"] : []),
    ...(underline ? ["<u>"] : []),
    ...(color ? [`<span style="color:${color}">`] : []),
    ...(highlight ? [`<span style="background-color:${highlight}">`] : []),
  ];
}

function escapeText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
