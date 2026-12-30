import type { Found } from "../model/search.ts";
import type { FoundPlace } from "../ui/showFound.ts";

const EDITOR = '[data-window="edit-scene"]';

/** Where a result is once its window or view is open. An idea on the board shows itself. */
export function foundPlace({ source, where }: Found): FoundPlace {
  switch (source.what) {
    case "scene": {
      const field = { title: "Title", precis: "Précis", text: "Main text" }[source.field];
      return { within: EDITOR, field };
    }
    case "role":
      return { within: `${EDITOR} [data-link="${CSS.escape(source.tag)}"]`, field: "Role" };
    case "chapter":
      return { within: `[data-stop="${CSS.escape(source.id)}"]` };
    case "unplacedChapter":
      return { within: "dialog[open]", field: "Title" };
    case "tag":
      return { within: "dialog[open]", field: where };
    case "otherName":
      return {
        within: `dialog[open] [data-other-name="${CSS.escape(source.name)}"]`,
        isText: true,
      };
    case "jotter":
      return { within: '[data-window="jotter"]', field: "Jotter notes" };
    case "story":
      return {
        within: '[role="tabpanel"]',
        field: source.field === "title" ? "Title of the story" : "Synopsis",
      };
    case "idea":
      return { within: `[data-retired="${CSS.escape(source.id)}"]` };
    case "note": {
      const note = `${EDITOR} li[data-chosen="true"]`;
      return where === "Note"
        ? { within: note, field: "Note on" }
        : { within: `${note} [data-passage]`, isText: true };
    }
  }
}
