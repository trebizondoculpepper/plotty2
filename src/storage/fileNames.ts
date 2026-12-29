const ENDING = ".story.ts";
/** In bytes. Systems allow about 255, and the browser may add a number. */
const LONGEST = 200;

/** The name of a file about a story with this title. By default it is the one that has the story. */
export function fileNameFor(title: string, ending = ENDING): string {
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
  return (name === "" ? "untitled" : name) + ending;
}

/** The title for a story whose file has none. */
export function titleFrom(fileName: string): string {
  return fileName.replace(/(\.story)?\.[^.]*$/i, "").trim();
}
