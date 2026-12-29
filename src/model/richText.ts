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
