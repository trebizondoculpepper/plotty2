import { allChapters } from "../model/placement.ts";
import { FIRST_HUB, sameHub, type HubWords } from "../model/hub.ts";
import { goalOf, goalOfScene, type Goal } from "../model/goal.ts";
import { fromLines, plainWords } from "../model/richText.ts";
import { isPlaced } from "../model/ideaBoard.ts";
import type { Became, Idea, RichText, Story } from "../model/story.ts";
import { storyOrder } from "../model/sceneOrder.ts";
import { FIRST_IMPORTANCE } from "../model/sceneWeight.ts";
import { INTENSITY } from "../model/tagLinks.ts";
import type * as File from "./storyFile.ts";

/** The version of the format. It goes up when an older app could no longer read a file. */
export const FORMAT = 2;

/** The kinds of things that have a definition of their own, by the start of its name. */
interface Kinds {
  readonly chapter: Written<File.Chapter>;
  readonly tag: File.Tag;
  readonly scene: Written<File.Scene>;
  readonly idea: File.Idea;
  readonly picture: File.Picture;
}
export type Kind = keyof Kinds;

export const TYPE_NAMES: Readonly<Record<Kind, string>> = {
  chapter: "Chapter",
  tag: "Tag",
  scene: "Scene",
  idea: "Idea",
  picture: "Picture",
};

/** Every field of a type in the file, as TypeScript, in the order in which they are written. */
type Fields<Type> = Readonly<Record<keyof Type, string | null>>;

/** Without what only older files have. */
type Written<Type> = Omit<Type, "notes" | "stamps">;

/**
 * A story as TypeScript that only defines it. The same story always gives the same text. With
 * `isApart` the images are left out, for a copy that keeps them beside the text.
 */
export function writeStory(story: Story, isApart = false): string {
  const {
    title,
    kind,
    goal,
    synopsis,
    chapters,
    unplacedChapters,
    tags,
    ideas,
    links,
    pictures,
    hub,
    guide,
  } = story;
  const scenes = storyOrder(story);
  const kinds = new Map<string, Kind>([
    ...allChapters(story).map(({ id }) => [id, "chapter"] as const),
    ...tags.map(({ id }) => [id, "tag"] as const),
    ...scenes.map(({ id }) => [id, "scene"] as const),
    ...ideas.map(({ id }) => [id, "idea"] as const),
  ]);

  const definitions = [
    ...allChapters(story).map((chapter) =>
      define("chapter", chapter.id, {
        title: quote(chapter.title),
        color: text(chapter.color ?? ""),
        ...length(goalOf(chapter)),
      }),
    ),
    ...tags.map((tag) =>
      define("tag", tag.id, {
        name: quote(tag.name),
        type: quote(tag.type),
        stamp: text(tag.stamp ?? ""),
        icon: tag.icon === null ? null : quote(tag.icon),
        description: text(tag.description),
        color: text(tag.color ?? ""),
        otherNames: list(tag.otherNames.map(quote)),
        notes: text(tag.notes),
      }),
    ),
    ...scenes.map((scene) =>
      define("scene", scene.id, {
        chapter: scene.chapter === null ? null : nameOf("chapter", scene.chapter),
        title: quote(scene.title),
        prompt: text(scene.prompt),
        color: text(scene.color ?? ""),
        precis: text(withNames(scene.precis)),
        text: text(withNames(scene.text)),
        tags: list(
          scene.tags.map(({ tag, intensity, role, words = "" }) => {
            const fields: Fields<File.TagLink> = {
              tag: nameOf("tag", tag),
              intensity: intensity === INTENSITY.initial ? null : String(intensity),
              role: text(role),
              words: text(words),
            };
            return `{ ${present(fields).join(", ")} }`;
          }),
        ),
        importance: scene.importance === FIRST_IMPORTANCE ? null : String(scene.importance),
        ...length(goalOfScene(scene)),
        angle: scene.angle === null ? null : String(scene.angle),
      }),
    ),
    ...ideas.map((idea) => {
      const words = plainWords(idea.text);
      return define("idea", idea.id, {
        type: quote(idea.type),
        text: quote(words),
        // Also where the plain words would be read as something else, such as two spaces as one.
        formatted: fromLines(words) === idea.text ? null : quote(idea.text),
        x: isPlaced(idea) ? String(idea.x) : null,
        y: isPlaced(idea) ? String(idea.y) : null,
        unplaced: isPlaced(idea) ? null : "true",
        where: idea.where === "board" ? null : quote(idea.where),
        reason: text(idea.reason),
        color: text(idea.color ?? ""),
        drawing: text(idea.drawing),
        tags: list(idea.tags.map((tag) => nameOf("tag", tag))),
        became: list(idea.became.map(({ kind, id }: Became) => nameOf(kind, id))),
        belongsTo: list(
          idea.belongsTo.map(({ kind, id }) => (kind === "book" ? quote(kind) : nameOf(kind, id))),
        ),
        about: about(idea),
      });
    }),
    ...pictures.map(({ id, of, name, source, shows, image }) =>
      define("picture", id, {
        of: nameOf(kinds.get(of) ?? "idea", of),
        name: text(name),
        source: text(source),
        shows: text(shows),
        image: isApart ? null : quote(image),
      }),
    ),
  ];

  const namesOf = (kind: Kind, things: readonly { readonly id: string }[]) =>
    list(things.map(({ id }) => nameOf(kind, id)));
  const whole: Fields<Written<File.Story>> = {
    format: String(FORMAT),
    title: quote(title),
    kind: kind === "novel" ? null : quote(kind),
    ...length(goal ?? null),
    synopsis: text(synopsis),
    chapters: namesOf("chapter", chapters),
    unplacedChapters: namesOf("chapter", unplacedChapters),
    tags: namesOf("tag", tags),
    scenes: namesOf("scene", scenes),
    ideas: namesOf("idea", ideas),
    links: list(
      links.map(({ between, label }) => {
        const fields: Fields<File.Link> = {
          between: `[${between.map((id) => nameOf("idea", id)).join(", ")}]`,
          label: text(label),
        };
        return `{ ${present(fields).join(", ")} }`;
      }),
    ),
    pictures: namesOf("picture", pictures),
    scenePictures: namesOf(
      "picture",
      pictures.filter(({ standsForScene }) => standsForScene),
    ),
    hub: sameHub(hub, FIRST_HUB) ? null : circles(hub),
    guide: guide === null ? null : quote(guide),
  };

  // Only the types that the file uses, as an editor marks the others.
  const used = [
    "Chapter",
    ...(ideas.length > 0 ? ["Idea"] : []),
    ...(pictures.length > 0 ? ["Picture"] : []),
    ...(scenes.length > 0 ? ["Scene"] : []),
    "Story",
    ...(tags.length > 0 ? ["Tag"] : []),
  ];
  return [
    `import type { ${used.join(", ")} } from "plotty";\n`,
    ...definitions,
    `export const story: Story = ${block(whole)};\n`,
  ].join("\n");
}

function define<Name extends Kind>(kind: Name, id: string, fields: Fields<Kinds[Name]>): string {
  return `const ${nameOf(kind, id)}: ${TYPE_NAMES[kind]} = ${block(fields)};\n`;
}

/** Only the one in the unit that the author chose. */
function length(goal: Goal | null) {
  return {
    target: goal?.unit === "words" ? String(goal.number) : null,
    minutes: goal?.unit === "minutes" ? String(goal.number) : null,
  };
}

/** Each circle has a line, so that versions compare. */
function circles({ inner, middle, outer, hidden }: HubWords): string {
  const words = (all: readonly string[]) => `[${all.map(quote).join(", ")}]`;
  const fields: Fields<File.Hub> = {
    inner: words(inner),
    middle: words(middle),
    outer: words(outer),
    hidden: hidden.length === 0 ? null : words(hidden),
  };
  return `{\n${present(fields)
    .map((field) => `    ${field},\n`)
    .join("")}  }`;
}

/** The name of a definition. It holds the id, so a thing keeps its name for good. */
function nameOf(kind: Kind, id: string): string {
  return `${kind}_${id}`;
}

/** One passage stands alone, as it did when an idea couldn't have more. */
function about({ id: idea, passages }: Idea): string | null {
  const entries = passages.map(({ id, scene, words, checked }) => {
    const fields: Fields<File.About> = {
      scene: nameOf("scene", scene),
      passage: quote(words),
      checked: checked === undefined ? null : quote(checked),
      mark: id === idea ? null : quote(nameOf("idea", id)),
    };
    return `{ ${present(fields).join(", ")} }`;
  });
  return entries.length === 1 ? entries[0] : list(entries);
}

/** In a file the highlight of an idea's first passage has the name of the idea. */
function withNames(words: RichText): RichText {
  return words.replace(/<mark data-n="/g, `$&${nameOf("idea", "")}`);
}

function block(fields: Readonly<Record<string, string | null>>): string {
  return `{\n${present(fields)
    .map((field) => `  ${field},\n`)
    .join("")}}`;
}

function present(fields: Readonly<Record<string, string | null>>): string[] {
  return Object.entries(fields).flatMap(([name, value]) =>
    value === null ? [] : [`${name}: ${value}`],
  );
}

/** One entry stands on the line of its field. More have a line each, so that versions compare. */
function list(entries: readonly string[]): string | null {
  if (entries.length === 0) return null;
  if (entries.length === 1) return `[${entries[0]}]`;
  return `[\n${entries.map((entry) => `    ${entry},\n`).join("")}  ]`;
}

function text(words: string): string | null {
  return words === "" ? null : quote(words);
}

function quote(words: string): string {
  // Some editors take these two signs for the end of a line.
  return JSON.stringify(words)
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
