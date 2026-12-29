const ENDING = ".story.ts";
/** In bytes. Systems allow about 255, and the browser may add a number. */
const LONGEST = 200;

/** The name of the file for a story with this title. */
export function fileNameFor(title: string): string {
  const allowed = title
    .replace(/[\\/:*?"<>|\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/gu, (sign) =>
      /\s/.test(sign) ? " " : "",
    )
    .replace(/\s+/g, " ")
    .trim();
  let name = "";
  let bytes = 0;
  for (const { segment } of new Intl.Segmenter("en").segment(allowed)) {
    bytes += new TextEncoder().encode(segment).length;
    if (bytes > LONGEST) break;
    name += segment;
  }
  name = name.trim();
  return (name === "" ? "untitled" : name) + ENDING;
}

/** The title for a story whose file has none. */
export function titleFrom(fileName: string): string {
  return fileName.replace(/(\.story)?\.[^.]*$/i, "").trim();
}
