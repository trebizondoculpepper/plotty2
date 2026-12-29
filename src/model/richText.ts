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
