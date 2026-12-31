/*
 * Takes a story file apart. It knows only what a story file may contain, which is a small part of
 * TypeScript, and nothing in the file is ever run.
 */

export type Value = { readonly line: number } & (
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "number"; readonly number: number }
  /** true, false or null. */
  | { readonly kind: "word"; readonly word: boolean | null }
  | { readonly kind: "name"; readonly name: string }
  | { readonly kind: "list"; readonly entries: readonly Value[] }
  | { readonly kind: "object"; readonly fields: readonly Field[] }
);

export interface Field {
  readonly name: string;
  readonly line: number;
  readonly value: Value;
}

export interface Definition {
  readonly name: string;
  /** The name of its type. */
  readonly type: string;
  readonly line: number;
  readonly value: Value;
}

export type Definitions =
  | { readonly ok: true; readonly definitions: readonly Definition[] }
  | {
      readonly ok: false;
      /** "more" is for what TypeScript allows but a story file doesn't. */
      readonly problem: "not a story" | "more";
      readonly line: number | null;
    };

type Token = { readonly line: number } & (
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "number"; readonly number: number }
  | { readonly kind: "name"; readonly text: string }
  | { readonly kind: "sign"; readonly text: string }
  | { readonly kind: "end" }
);

/** Deeper than any story, and far from what would use up the memory. */
const DEEPEST = 20;

class Refusal extends Error {
  readonly problem: "not a story" | "more";
  readonly line: number;

  constructor(problem: "not a story" | "more", line: number) {
    super(problem);
    this.problem = problem;
    this.line = line;
  }
}

export function readDefinitions(file: string): Definitions {
  if (!/\bexport\s+const\s+story\b/.test(file)) {
    return { ok: false, problem: "not a story", line: null };
  }
  try {
    return { ok: true, definitions: readFile(new Tokens(file)) };
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return { ok: false, problem: error.problem, line: error.line };
  }
}

function readFile(tokens: Tokens): readonly Definition[] {
  if (isWord(tokens.next, "import")) skipImport(tokens);
  const definitions: Definition[] = [];
  while (tokens.next.kind !== "end") {
    const exported = isWord(tokens.next, "export");
    if (exported) tokens.take();
    if (!isWord(tokens.next, "const")) {
      throw new Refusal("more", tokens.next.line);
    }
    tokens.take();
    const { text: name, line } = takeName(tokens);
    // Only the story itself is there for others.
    if (exported !== (name === "story")) throw new Refusal("more", line);
    takeSign(tokens, ":");
    const type = takeName(tokens).text;
    takeSign(tokens, "=");
    definitions.push({ name, type, line, value: readValue(tokens, 0) });
    if (isSign(tokens.next, ";")) tokens.take();
  }
  return definitions;
}

/** The import gives an editor the types. The app has them, and fetches nothing. */
function skipImport(tokens: Tokens): void {
  const { line } = tokens.take();
  if (!isWord(tokens.take(), "type")) throw new Refusal("more", line);
  takeSign(tokens, "{");
  while (!isSign(tokens.next, "}")) {
    takeName(tokens);
    if (!isSign(tokens.next, "}")) takeSign(tokens, ",");
  }
  tokens.take();
  if (!isWord(tokens.take(), "from") || tokens.take().kind !== "text") {
    throw new Refusal("not a story", line);
  }
  if (isSign(tokens.next, ";")) tokens.take();
}

function readValue(tokens: Tokens, depth: number): Value {
  const token = tokens.take();
  const { line } = token;
  if (depth > DEEPEST) throw new Refusal("more", line);
  if (token.kind === "text") return { kind: "text", text: token.text, line };
  if (token.kind === "number") return { kind: "number", number: token.number, line };
  if (token.kind === "name") {
    if (token.text === "true" || token.text === "false") {
      return { kind: "word", word: token.text === "true", line };
    }
    if (token.text === "null") return { kind: "word", word: null, line };
    return { kind: "name", name: token.text, line };
  }
  if (isSign(token, "-") && tokens.next.kind === "number") {
    const { number } = tokens.next;
    tokens.take();
    return { kind: "number", number: -number, line };
  }
  if (isSign(token, "[")) {
    const entries: Value[] = [];
    readUntil(tokens, "]", () => entries.push(readValue(tokens, depth + 1)));
    return { kind: "list", entries, line };
  }
  if (isSign(token, "{")) {
    const fields: Field[] = [];
    readUntil(tokens, "}", () => {
      const name = tokens.take();
      if (name.kind !== "name" && name.kind !== "text") throw unexpected(name);
      takeSign(tokens, ":");
      const value = readValue(tokens, depth + 1);
      fields.push({ name: name.text, line: name.line, value });
    });
    return { kind: "object", fields, line };
  }
  throw unexpected(token);
}

/** Reads what stands between commas. There may be one after the last. */
function readUntil(tokens: Tokens, end: string, readOne: () => void): void {
  while (!isSign(tokens.next, end)) {
    readOne();
    if (!isSign(tokens.next, end)) takeSign(tokens, ",");
  }
  tokens.take();
}

function isWord(token: Token, word: string): boolean {
  return token.kind === "name" && token.text === word;
}

function isSign(token: Token, sign: string): boolean {
  return token.kind === "sign" && token.text === sign;
}

function takeSign(tokens: Tokens, sign: string): void {
  const token = tokens.take();
  if (!isSign(token, sign)) throw unexpected(token);
}

function takeName(tokens: Tokens): { readonly text: string; readonly line: number } {
  const token = tokens.take();
  if (token.kind !== "name") throw unexpected(token);
  return token;
}

/** Signs that a story file never has belong to calculations, calls and the like. */
function unexpected(token: Token): Refusal {
  const known = token.kind !== "sign" || /[{}[\]:,;=\d]/.test(token.text);
  return new Refusal(known ? "not a story" : "more", token.line);
}

const SPACE = /(?:\s|\/\/[^\n\r\u2028\u2029]*|\/\*[^]*?\*\/)+/y;
const NAME = /[\p{ID_Start}$_][\p{ID_Continue}$]*/uy;
const NUMBER = /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?(?![\p{ID_Continue}$])/uy;
// The image of a picture can have a million signs, so nothing here is tried one sign at a time.
const TEXT =
  /"[^"\\\n\r]*(?:\\(?:\r\n|[^])[^"\\\n\r]*)*"|'[^'\\\n\r]*(?:\\(?:\r\n|[^])[^'\\\n\r]*)*'/y;

/** The file piece by piece. It looks no further than it has to, so the first problem counts. */
class Tokens {
  next: Token;
  private at = 0;
  private line = 1;
  private readonly file: string;

  constructor(file: string) {
    this.file = file;
    this.next = this.read();
  }

  take(): Token {
    const token = this.next;
    if (token.kind !== "end") this.next = this.read();
    return token;
  }

  private read(): Token {
    this.match(SPACE);
    const { line } = this;
    if (this.at >= this.file.length) return { kind: "end", line };
    const name = this.match(NAME);
    if (name !== null) return { kind: "name", text: name, line };
    const number = this.match(NUMBER);
    if (number !== null) return { kind: "number", number: Number(number), line };
    const quoted = this.match(TEXT);
    if (quoted !== null) return { kind: "text", text: unquote(quoted, line), line };
    const sign = this.file[this.at];
    // A text without its end.
    if (sign === '"' || sign === "'") throw new Refusal("not a story", line);
    this.at += 1;
    return { kind: "sign", text: sign, line };
  }

  private match(pattern: RegExp): string | null {
    pattern.lastIndex = this.at;
    const [found] = pattern.exec(this.file) ?? [];
    if (found === undefined) return null;
    this.at += found.length;
    this.line += found.match(/\r\n|[\n\r]/g)?.length ?? 0;
    return found;
  }
}

const ESCAPES: Readonly<Record<string, string>> = {
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
  v: "\v",
  0: "\0",
};

function unquote(quoted: string, line: number): string {
  return quoted
    .slice(1, -1)
    .replace(
      /\\(?:u\{([\da-fA-F]+)\}|u([\da-fA-F]{4})|x([\da-fA-F]{2})|(\r\n|[^]))/g,
      (_, long?: string, four?: string, two?: string, one: string = "") => {
        const code = long ?? four ?? two;
        if (code !== undefined) {
          const point = Number.parseInt(code, 16);
          if (point > 0x10ffff) throw new Refusal("not a story", line);
          return long === undefined ? String.fromCharCode(point) : String.fromCodePoint(point);
        }
        // An unfinished code.
        if (one === "u" || one === "x") throw new Refusal("not a story", line);
        if (/[\n\r\u2028\u2029]/.test(one)) return "";
        return ESCAPES[one] ?? one;
      },
    );
}
