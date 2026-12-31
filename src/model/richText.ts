import type { RichText } from "./story.ts";

const ESCAPES: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };

/** Plain text as formatted text, with a paragraph for each line that says something. */
export function toRichText(text: string): RichText {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => `<p>${line.replace(/[&<>]/g, (sign) => ESCAPES[sign])}</p>`)
    .join("");
}

/**
 * Plain text as formatted text, with a paragraph for each line, also for an empty one, so that
 * `linesOf` gives the same lines again. Spaces are as formatted text has them: one at a time.
 */
export function fromLines(text: string): RichText {
  if (text.trim() === "") return "";
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.replace(/[ \t\f\u00a0]+/g, " ").replace(/^ | $/g, ""))
    .map((line) => `<p>${line.replace(/[&<>]/g, (sign) => ESCAPES[sign])}</p>`)
    .join("");
}

/** The lines of a text that has no formatting. One that has some gives null. */
export function linesOf(text: RichText): string | null {
  if (text === "") return "";
  if (!/^(?:<p>[^<]*<\/p>)+$/.test(text)) return null;
  return text
    .slice("<p>".length, -"</p>".length)
    .split("</p><p>")
    .map((line) => line.replace(/&(?:amp|lt|gt);/g, (sign) => SIGNS[sign]))
    .join("\n");
}

/** The words of formatted text. One without formatting keeps its empty lines too. */
export function plainWords(text: RichText): string {
  return linesOf(text) ?? toPlainText(text);
}

/** A word is anything without a space in it. */
export function countWords(text: RichText): number {
  return toPlainText(text).match(/\S+/g)?.length ?? 0;
}

const SIGNS: Readonly<Record<string, string>> = { "&amp;": "&", "&lt;": "<", "&gt;": ">" };

/** The words of formatted text, with a line for each paragraph, list item and line break. */
export function toPlainText(text: RichText): string {
  return text
    .replace(/<br>|<\/?(?:p|ul|ol|li)>/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:amp|lt|gt);/g, (sign) => SIGNS[sign])
    .split("\n")
    .filter((line) => line !== "")
    .join("\n");
}
