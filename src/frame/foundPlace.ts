import type { Found } from "../model/search.ts";
import type { FoundPlace } from "../ui/showFound.ts";

const inspector = (name: string, id: string) =>
  `[data-window="${name}"][data-object="${CSS.escape(id)}"]`;

/** Where a result is once its window or view is open. An idea on the board shows itself. */
export function foundPlace({ source, where }: Found): FoundPlace {
  switch (source.what) {
    case "scene": {
      const field = { title: "Title", precis: "Précis", text: "Main text" }[source.field];
      return { within: inspector("edit-scene", source.id), field };
    }
    case "role":
      return {
        within: `${inspector("edit-scene", source.id)} [data-link="${CSS.escape(source.tag)}"]`,
        field: "Role",
      };
    case "chapter":
      return { within: `[data-stop="${CSS.escape(source.id)}"]` };
    case "unplacedChapter":
      return { within: inspector("chapter", source.id), field: "Title" };
    case "tag":
      return { within: inspector("tag", source.id), field: where };
    case "otherName":
      return {
        within: `${inspector("tag", source.id)} [data-other-name="${CSS.escape(source.name)}"]`,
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
      return { within: `[data-resolved="${CSS.escape(source.id)}"]` };
    case "note": {
      const note = `${inspector("edit-scene", source.scene)} li[data-chosen="true"]`;
      return where === "Note"
        ? { within: note, field: "Note on" }
        : { within: `${note} [data-passage]`, isText: true };
    }
  }
}
