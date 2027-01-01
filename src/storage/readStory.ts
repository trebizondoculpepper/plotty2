import { readDrawing, writeDrawing } from "../model/drawing.ts";
import { cleanRichText } from "../model/cleanRichText.ts";
import { fromLines } from "../model/richText.ts";
import { freeSpot, isPlaced, type Spot } from "../model/ideaBoard.ts";
import { isGoal, UNITS, type Goal } from "../model/goal.ts";
import { GUIDE_IDS } from "../model/guide.ts";
import { CIRCLES, cleanHub, FIRST_HUB, type Circle, type HubWords } from "../model/hub.ts";
import { newId } from "../model/id.ts";
import { placedIn } from "../model/placement.ts";
import { cleanName, sameName } from "../model/names.ts";
import {
  type Became,
  type Belonging,
  type Chapter,
  type Color,
  type Idea,
  type IdeaLink,
  type IdeaType,
  type NotedPassage,
  type Picture,
  type RichText,
  type Scene,
  type Story,
  WHOLE_BOOK,
  type Tag,
  type TagLink,
} from "../model/story.ts";
import { FIRST_IMPORTANCE, importanceOf, type Importance } from "../model/sceneWeight.ts";
import { CRUMB, toAngle } from "../model/track.ts";
import { STAMPS, type StampKind } from "../model/stampKinds.ts";
import { isImage } from "../model/pictures.ts";
import { isColor } from "../model/recolor.ts";
import { divisionOf, firstTitle, STORY_KINDS, type StoryKind } from "../model/storyKind.ts";
import { nearestIntensity } from "../model/tagLinks.ts";
import { differentNames, firstSymbol } from "../model/tags.ts";
import {
  FIRST_TAG_TYPE,
  IDEA_TYPE_IDS,
  TAG_TYPE_IDS,
  TAG_TYPES,
  type TagTypeId,
} from "../model/tagTypes.ts";
import { readDefinitions, type Definition, type Field, type Value } from "./definitions.ts";
import { ideasOfPages, type OldPage } from "./oldPages.ts";
import { stampsAsLinks, type OldStamp } from "./oldStamps.ts";
import { OLD_IDEA_TYPES } from "./oldIdeaTypes.ts";
import { FORMAT, TYPE_NAMES, type Kind } from "./writeStory.ts";

/** The image of a picture, for a copy that keeps the images beside the text. */
export type StoredImage = Pick<Picture, "id" | "image">;

/** Something in a file that wasn't right, and what became of it. */
export interface Mistake {
  readonly line: number;
  /** What it is in, such as "Tag “Cinders”", or null for something without a name. */
  readonly thing: string | null;
  readonly problem: string;
  readonly result: string;
}

export type ReadStory =
  | { readonly ok: true; readonly story: Story; readonly mistakes: readonly Mistake[] }
  /** The message says why the file doesn't open. */
  | { readonly ok: false; readonly reason: NotAStory; readonly message: string };

export type NotAStory = "not-a-story" | "more-than-definitions" | "newer-format";

/**
 * Reads a story file as data. A mistake costs as little of the story as possible. `images` are those
 * that aren't in the file.
 */
export function readStory(file: string, images: readonly StoredImage[] = []): ReadStory {
  // Some editors put this sign before the text.
  const read = readDefinitions(file.replace(/^\ufeff/, ""));
  if (!read.ok) {
    const { problem, line } = read;
    if (problem === "more") {
      return {
        ok: false,
        reason: "more-than-definitions",
        message: `This file has more than definitions in it, on line ${line}. A story file only describes a story, so it wasn't opened.`,
      };
    }
    const where = line === null ? "" : ` The problem is on line ${line}.`;
    return { ok: false, reason: "not-a-story", message: `This isn't a story file.${where}` };
  }
  return new Reader(read.definitions, images).read();
}

/**
 * Until tags had fixed types, each story had types of its own, as things of this type. Copies and
 * files from then still have them.
 */
const OLD_TYPE = "TagType";
/** Those that can be read. Before the second, ideas had types of their own. */
const FORMATS: readonly number[] = [1, FORMAT];

const KINDS: readonly Kind[] = ["chapter", "tag", "scene", "idea", "picture"];

/** One thing in the file, with the id that it gets in the story. */
interface Thing {
  readonly id: string;
  readonly kind: Kind;
  readonly definition: Definition;
}

class Reader {
  private readonly mistakes: Mistake[] = [];
  private readonly definitions: readonly Definition[];
  private readonly things = new Map<string, Thing>();
  private readonly ids = new Set<string>();
  /** The passages of all ideas, by the names of their highlights. */
  private readonly highlights = new Map<string, { readonly id: string; readonly entry: Value }>();
  private readonly story: Definition | undefined;
  /** Where unplaced scenes stand that were read so far. */
  private readonly angles: number[] = [];
  /** What a story from an older version calls its types, by the names of their definitions. */
  private readonly oldTypes = new Map<string, string>();

  /** The id of the tag that is the stamp with words. Tags are read before scenes. */
  private textStamp: string | undefined;

  /** What an older version of the app kept as pages of notes. */
  private readonly pages: OldPage[] = [];

  /** And the stamps that it kept beside the tags, by their scenes. */
  private readonly oldStamps = new Map<string, readonly OldStamp[]>();

  private readonly images: readonly StoredImage[];

  constructor(definitions: readonly Definition[], images: readonly StoredImage[]) {
    this.definitions = definitions;
    this.images = images;
    this.story = definitions.find(({ name }) => name === "story");
    const { ids } = this;
    for (const definition of definitions) {
      const { name, type, line, value } = definition;
      if (definition === this.story) continue;
      if (type === OLD_TYPE) {
        this.oldTypes.set(name, this.text(this.fieldsOf(value, name, ["name"]), "name", line));
        continue;
      }
      const kind = KINDS.find((each) => TYPE_NAMES[each] === type);
      if (!kind) {
        this.note(line, `${name} has the type ${type}, which doesn't exist.`, "It was left out.");
      } else if (this.things.has(name) || name === "story") {
        this.note(line, `${name} is defined twice.`, "The first one counts.");
      } else {
        const own = name.startsWith(`${kind}_`) ? name.slice(kind.length + 1) : name;
        const id = own !== "" && !ids.has(own) ? own : newId(ids);
        ids.add(id);
        this.things.set(name, { id, kind, definition });
      }
    }
    // The scenes have the highlights, and are read before the ideas.
    for (const { id: idea, kind, definition } of this.things.values()) {
      const { name, value } = definition;
      if (kind !== "idea" || value.kind !== "object") continue;
      for (const entry of entriesOf(value.fields.find((field) => field.name === "about"))) {
        const mark = markOf(name, entry);
        if (this.highlights.has(mark)) continue;
        const own = mark.replace(/^idea_/, "");
        const id = mark === name ? idea : /^[\w-]+$/.test(own) && !ids.has(own) ? own : newId(ids);
        ids.add(id);
        this.highlights.set(mark, { id, entry });
      }
    }
  }

  read(): ReadStory {
    if (!this.story)
      return { ok: false, reason: "not-a-story", message: "This isn't a story file." };
    const fields = this.fieldsOf(this.story.value, "story", [
      "format",
      "title",
      "kind",
      "target",
      "minutes",
      "synopsis",
      "chapters",
      "unplacedChapters",
      "tags",
      ...(this.oldTypes.size > 0 ? ["tagTypes"] : []),
      "scenes",
      "ideas",
      "links",
      "pictures",
      "scenePictures",
      "notes",
      "hub",
      "guide",
    ]);
    const { line } = this.story;
    const format = fields.get("format")?.value;
    if (format?.kind === "number" && format.number > FORMAT) {
      return {
        ok: false,
        reason: "newer-format",
        message: "This story was saved by a newer version of the app.",
      };
    }
    if (format?.kind !== "number" || !FORMATS.includes(format.number)) {
      this.note(format?.line ?? line, "The format isn't right.", `It was read as ${FORMAT}.`);
    }
    const kind = this.oneOf(fields.get("kind"), STORY_KINDS) ?? "novel";
    const placed = this.named("chapter", fields.get("chapters"));
    const unplaced = this.named("chapter", fields.get("unplacedChapters"), placed);
    const book = [...placed, ...this.unlisted("chapter", [...placed, ...unplaced])];
    this.page(fields, WHOLE_BOOK);
    const story: Story = {
      title: this.text(fields, "title", line),
      kind,
      goal: this.goal(fields),
      synopsis: this.richText(fields, "synopsis"),
      chapters: this.book(book, line, kind),
      unplacedChapters: this.chapters(unplaced),
      tags: this.tags(this.listed("tag", fields.get("tags"))),
      scenes: this.listed("scene", fields.get("scenes")).map((thing) => this.scene(thing)),
      ideas: this.ideas(this.listed("idea", fields.get("ideas"))),
      links: this.links(fields.get("links")),
      pictures: this.withChosen(
        this.pictures(this.listed("picture", fields.get("pictures"))),
        fields.get("scenePictures"),
      ),
      hub: this.hub(fields.get("hub")),
      guide: this.oneOf(fields.get("guide"), GUIDE_IDS, "Guidance is off.") ?? null,
    };
    const isPlaced = placedIn(story);
    const onlyUnplaced = story.scenes.map((scene) =>
      scene.angle !== null && isPlaced(scene) ? { ...scene, angle: null } : scene,
    );
    const ideas = [...story.ideas, ...ideasOfPages(this.pages, this.ids)];
    const clean: Story = { ...story, scenes: onlyUnplaced, ideas };
    const mistakes = this.mistakes.sort((a, b) => a.line - b.line);
    return { ok: true, story: stampsAsLinks(clean, this.oldStamps), mistakes };
  }

  private book(things: readonly Thing[], line: number, kind: StoryKind): readonly Chapter[] {
    if (things.length === 0) {
      const { many } = divisionOf({ kind });
      this.note(line, `The story has no ${many}.`, "It has one now.");
      const taken = [...this.things.values()].map(({ id }) => id);
      return [{ id: newId(taken), title: firstTitle(kind), color: null }];
    }
    return this.chapters(things);
  }

  private chapters(things: readonly Thing[]): readonly Chapter[] {
    return things.map(({ id, definition }) => {
      const fields = this.fieldsOf(definition.value, definition.name, [
        "title",
        "color",
        "target",
        "minutes",
        "notes",
      ]);
      this.page(fields, { kind: "chapter", id });
      const goal = this.goal(fields);
      return {
        id,
        title: this.text(fields, "title", definition.line),
        color: this.color(fields, "It has none."),
        ...(goal && { goal }),
      };
    });
  }

  private tags(things: readonly Thing[]): readonly Tag[] {
    const names: string[] = [];
    const stamps: StampKind[] = [];
    return things.map(({ id, definition }) => {
      const { line } = definition;
      const fields = this.fieldsOf(definition.value, definition.name, [
        "name",
        "type",
        "stamp",
        "icon",
        "description",
        "color",
        "otherNames",
        "notes",
      ]);
      const type = this.tagType(fields.get("type"), definition.name);
      if (!fields.has("type")) {
        this.note(line, `${definition.name} has no type.`, "It is Unknown.");
      }
      const stamp = this.oneOf(fields.get("stamp"), STAMPS);
      const isFirst = stamp !== undefined && !stamps.includes(stamp);
      if (isFirst) {
        stamps.push(stamp);
        if (stamp === "words") this.textStamp = id;
      } else if (stamp) {
        this.note(line, "Another tag is this stamp already.", "The first one counts.");
      }
      return {
        id,
        name: this.ownName(this.name(fields, "Tag", line), names, line),
        type: type ?? FIRST_TAG_TYPE,
        ...(isFirst && { stamp }),
        icon: fields.has("icon") ? firstSymbol(this.optional(fields, "icon")) : null,
        description: this.richText(fields, "description"),
        color: this.color(fields, "It has the one of its type."),
        otherNames: differentNames(
          this.entries(fields.get("otherNames")).flatMap((entry) => {
            if (entry.kind === "text") return [entry.text];
            this.wrong(entry.line, "otherNames");
            return [];
          }),
        ),
        notes: this.optional(fields, "notes"),
      };
    });
  }

  private tagType(field: Field | undefined, tag: string): TagTypeId | undefined {
    const name = field?.value.kind === "name" ? this.oldTypes.get(field.value.name) : undefined;
    if (!field || name === undefined) return this.oneOf(field, TAG_TYPE_IDS, "It is Unknown.");
    const same = TAG_TYPES.find((type) => sameName(type.name, name))?.id;
    const type = same ?? (sameName(name, "Object") ? "thing" : undefined);
    if (type === undefined) {
      this.note(
        field.line,
        `The type “${name}” of ${tag} doesn't exist any more.`,
        "It is Unknown.",
      );
    }
    return type;
  }

  private scene({ id, definition }: Thing): Scene {
    const fields = this.fieldsOf(definition.value, definition.name, [
      "chapter",
      "title",
      "prompt",
      "color",
      "precis",
      "text",
      "notes",
      "tags",
      "stamps",
      "importance",
      "target",
      "minutes",
      "angle",
    ]);
    this.page(fields, { kind: "scene", id });
    this.oldStamps.set(id, this.stamps(fields.get("stamps")));
    const chapter = fields.get("chapter");
    const goal = this.goal(fields);
    const tags: TagLink[] = [];
    for (const entry of this.entries(fields.get("tags"))) {
      const link = this.link(entry);
      if (!link) continue;
      if (tags.some(({ tag }) => tag === link.tag)) {
        this.note(entry.line, "The scene has this tag already.", "The first link counts.");
      } else {
        tags.push(link);
      }
    }
    return {
      id,
      chapter:
        (chapter && this.refer(chapter.value, ["chapter"], "The scene is unplaced.")?.id) ?? null,
      title: this.text(fields, "title", definition.line),
      prompt: this.optional(fields, "prompt"),
      color: this.color(fields, "It has the one of its place."),
      precis: this.richText(fields, "precis", definition.name),
      text: this.richText(fields, "text", definition.name),
      tags,
      importance: this.importance(fields.get("importance")),
      target: goal?.unit === "words" ? goal.number : null,
      ...(goal?.unit === "minutes" && { minutes: goal.number }),
      angle: this.angle(fields.get("angle")),
    };
  }

  private page(fields: ReadonlyMap<string, Field>, link: Belonging): void {
    this.pages.push({ link, notes: this.richText(fields, "notes") });
  }

  private importance(field: Field | undefined): Importance {
    if (!field) return FIRST_IMPORTANCE;
    const importance = field.value.kind === "number" ? importanceOf(field.value.number) : null;
    if (importance === null) this.wrong(field.line, field.name);
    return importance ?? FIRST_IMPORTANCE;
  }

  /** In words or in minutes, each of which has a field. */
  private goal(fields: ReadonlyMap<string, Field>): Goal | null {
    let found: Goal | null = null;
    for (const unit of UNITS) {
      const field = fields.get(unit === "words" ? "target" : unit);
      if (!field) continue;
      const goal = field.value.kind === "number" ? { unit, number: field.value.number } : null;
      if (goal === null || !isGoal(goal)) this.wrong(field.line, field.name);
      else if (found) this.note(field.line, "There is a target in words too.", "That one counts.");
      else found = goal;
    }
    return found;
  }

  /** Two scenes at one place would cover each other, so only the first has it. */
  private angle(field: Field | undefined): number | null {
    if (!field) return null;
    const { value } = field;
    if (value.kind !== "number" || value.number < 0 || value.number >= 360) {
      this.wrong(field.line, field.name);
      return null;
    }
    const angle = toAngle(value.number);
    if (this.angles.some((other) => Math.abs(other - angle) < CRUMB)) {
      this.note(field.line, "Another scene stands here already.", "It gets the next free place.");
      return null;
    }
    this.angles.push(angle);
    return angle;
  }

  private stamps(field: Field | undefined): readonly OldStamp[] {
    const stamps: OldStamp[] = [];
    for (const entry of this.entries(field)) {
      const kind = STAMPS.find((each) => entry.kind === "text" && entry.text === each);
      const isOwn = entry.kind === "object";
      if (!isOwn && (kind === undefined || kind === "words")) {
        this.note(entry.line, "There is no such stamp.", "It was left out.");
        continue;
      }
      const stamp: OldStamp = isOwn
        ? {
            kind: "words",
            words: cleanName(
              this.text(this.fieldsOf(entry, "A stamp", ["words"]), "words", entry.line),
            ),
          }
        : { kind: kind ?? "words", words: "" };
      if (stamps.some((other) => other.kind === stamp.kind)) {
        this.note(entry.line, "The scene has this stamp already.", "The first one counts.");
      } else {
        stamps.push(stamp);
      }
    }
    return stamps;
  }

  private link(entry: Value): TagLink | null {
    const fields = this.fieldsOf(entry, "The link", ["tag", "intensity", "role", "words"]);
    const tag = fields.get("tag");
    if (!tag) {
      this.note(entry.line, "A link to a tag names no tag.", "The link was left out.");
      return null;
    }
    const thing = this.refer(tag.value, ["tag"], "The link was left out.");
    if (!thing) return null;
    const role = cleanName(this.optional(fields, "role"));
    const intensity = this.intensity(fields.get("intensity"));
    const words = cleanName(this.optional(fields, "words"));
    if (words === "") return { tag: thing.id, intensity, role };
    if (this.textStamp === thing.id) return { tag: thing.id, intensity, role, words };
    this.note(entry.line, "Only the stamp “words” has words.", "They are added to the role.");
    return { tag: thing.id, intensity, role: role === "" ? words : `${role}; ${words}` };
  }

  private intensity(field: Field | undefined): number {
    if (!field) return nearestIntensity(null);
    if (field.value.kind !== "number") {
      this.wrong(field.line, field.name);
      return nearestIntensity(null);
    }
    const { number } = field.value;
    const nearest = nearestIntensity(number);
    if (nearest !== number) {
      this.note(field.line, `There is no intensity of ${number}.`, `It is ${nearest}.`);
    }
    return nearest;
  }

  private ideas(things: readonly Thing[]): readonly Idea[] {
    const ideas = things.map((thing) => this.idea(thing));
    // Those that have a spot keep it, whichever comes first.
    const taken: Spot[] = ideas.map(({ idea }) => idea).filter(isPlaced);
    return ideas.map(({ idea, isUnplaced }) => {
      if (isPlaced(idea)) return idea;
      if (isUnplaced) return { ...idea, x: null, y: null };
      const spot = freeSpot(taken);
      taken.push(spot);
      return { ...idea, ...spot };
    });
  }

  private pixels(field: Field | undefined): number | null {
    if (!field) return null;
    if (field.value.kind === "number" && Number.isFinite(field.value.number)) {
      return Math.round(field.value.number) + 0;
    }
    this.wrong(field.line, field.name);
    return null;
  }

  /** An idea without a place gets one, unless its definition says that it has none. */
  private idea(own: Thing): { readonly idea: Idea; readonly isUnplaced: boolean } {
    const { id, definition } = own;
    const { line } = definition;
    const fields = this.fieldsOf(definition.value, definition.name, [
      "type",
      "text",
      "formatted",
      "x",
      "y",
      "unplaced",
      "where",
      "reason",
      "color",
      "drawing",
      "tags",
      "became",
      "belongsTo",
      "about",
    ]);
    const became: Became[] = [];
    for (const entry of this.entries(fields.get("became"))) {
      const thing = this.refer(entry, ["scene", "tag"], "It was left out.");
      if (!thing) continue;
      if (became.some((other) => other.id === thing.id)) {
        this.note(entry.line, "The idea is linked to this already.", "The first link counts.");
      } else {
        became.push({ kind: thing.kind === "tag" ? "tag" : "scene", id: thing.id });
      }
    }
    const belongsTo: Belonging[] = [];
    for (const entry of this.entries(fields.get("belongsTo"))) {
      const isBook = entry.kind === "text" && entry.text === "book";
      const thing = isBook
        ? WHOLE_BOOK
        : this.refer(entry, ["scene", "chapter"], "It was left out.");
      if (!thing) continue;
      if (belongsTo.some((other) => other.id === thing.id)) {
        this.note(entry.line, "The idea belongs to this already.", "The first link counts.");
      } else if (isBook) {
        belongsTo.push(WHOLE_BOOK);
      } else {
        belongsTo.push({ kind: thing.kind === "chapter" ? "chapter" : "scene", id: thing.id });
      }
    }
    const tags: string[] = [];
    for (const entry of this.entries(fields.get("tags"))) {
      const tag = this.refer(entry, ["tag"], "It was left out.");
      if (!tag) continue;
      if (tags.includes(tag.id) || became.some(({ id: other }) => other === tag.id)) {
        this.note(entry.line, "The idea has this tag already.", "The first link counts.");
      } else {
        tags.push(tag.id);
      }
    }
    if (!fields.has("type")) this.note(line, `${definition.name} has no type.`, "It is an event.");
    const where = this.oneOf(fields.get("where"), ["board", "retired"]) ?? "board";
    const reason = this.optional(fields, "reason");
    if (where === "board" && reason !== "") {
      this.note(line, "Only a resolved idea has a reason.", "It was left out.");
    }
    const unplaced = fields.get("unplaced");
    const isUnplaced = unplaced?.value.kind === "word" && unplaced.value.word === true;
    if (unplaced && !isUnplaced) this.wrong(unplaced.line, unplaced.name);
    const idea: Idea = {
      id,
      text:
        this.richText(fields, "formatted") ||
        cleanRichText(fromLines(this.text(fields, "text", line))),
      type: this.ideaType(fields.get("type")),
      x: this.pixels(fields.get("x")),
      y: this.pixels(fields.get("y")),
      where,
      reason: where === "retired" ? reason : "",
      color: this.color(fields, "It has the one of its type."),
      drawing: this.drawing(fields),
      tags,
      became,
      belongsTo,
      passages: this.passages(own, fields.get("about")),
    };
    return { idea, isUnplaced };
  }

  private ideaType(field: Field | undefined): IdeaType {
    const old = field?.value.kind === "text" ? OLD_IDEA_TYPES.get(field.value.text) : undefined;
    if (old) return old;
    const type = this.oneOf(field, IDEA_TYPE_IDS, "It is Unknown.");
    return type ?? (field ? "unknown" : "event");
  }

  private links(field: Field | undefined): readonly IdeaLink[] {
    const links: IdeaLink[] = [];
    for (const entry of this.entries(field)) {
      const fields = this.fieldsOf(entry, "The link", ["between", "label"]);
      const named = this.entries(fields.get("between"));
      const ideas = named.flatMap(
        (value) => this.refer(value, ["idea"], "The link was left out.")?.id ?? [],
      );
      // What was wrong with a name has been said.
      if (ideas.length < named.length) continue;
      const [one, other] = ideas;
      if (ideas.length !== 2 || one === other) {
        this.note(entry.line, "A link needs two different ideas.", "It was left out.");
      } else if (links.some(({ between }) => between.includes(one) && between.includes(other))) {
        this.note(entry.line, "The two ideas are linked already.", "The first link counts.");
      } else {
        links.push({ between: [one, other], label: cleanName(this.optional(fields, "label")) });
      }
    }
    return links;
  }

  private pictures(things: readonly Thing[]): readonly Picture[] {
    const result = "The picture was left out.";
    return things.flatMap(({ id, definition }) => {
      const { name, line, value } = definition;
      const fields = this.fieldsOf(value, name, ["of", "name", "source", "shows", "image"]);
      const of = fields.get("of");
      if (!of) this.note(line, `${name} is a picture of nothing.`, result);
      const thing = of && this.refer(of.value, ["scene", "chapter", "tag", "idea"], result);
      if (!thing) return [];
      const called = cleanName(this.optional(fields, "name"));
      const source = this.optional(fields, "source");
      const shows = this.optional(fields, "shows").trim();
      const field = fields.get("image");
      const image =
        field?.value.kind === "text"
          ? field.value.text
          : this.images.find((stored) => !field && stored.id === id)?.image;
      if (image !== undefined && isImage(image)) {
        return [{ id, of: thing.id, name: called, source, shows, image, standsForScene: false }];
      }
      const problem = field || image !== undefined ? "isn't one that the app knows" : "isn't here";
      this.note(field?.line ?? line, `The image of ${name} ${problem}.`, result);
      return [];
    });
  }

  /** Marks those that stand for their scene. One that was left out has been told of already. */
  private withChosen(pictures: readonly Picture[], field: Field | undefined): readonly Picture[] {
    const scenes = new Set(
      [...this.things.values()].filter(({ kind }) => kind === "scene").map(({ id }) => id),
    );
    const chosen = new Map<string, string>();
    for (const entry of this.entries(field)) {
      const thing = this.refer(entry, ["picture"], "It stands for no scene.");
      const picture = pictures.find(({ id }) => id === thing?.id);
      if (!picture) continue;
      if (!scenes.has(picture.of)) {
        this.note(entry.line, "This isn’t a picture of a scene.", "It stands for no scene.");
      } else if (chosen.has(picture.of)) {
        this.note(entry.line, "The scene has a picture already.", "The first one counts.");
      } else {
        chosen.set(picture.of, picture.id);
      }
    }
    return pictures.map((picture) =>
      chosen.get(picture.of) === picture.id ? { ...picture, standsForScene: true } : picture,
    );
  }

  private drawing(fields: ReadonlyMap<string, Field>): string {
    const text = this.optional(fields, "drawing");
    const strokes = readDrawing(text);
    const parts = text === "" ? 0 : text.split("/").length;
    if (strokes.length < parts) {
      const line = fields.get("drawing")?.line ?? 0;
      this.note(line, "A part of a sketch makes no sense.", "It was left out.");
    }
    return writeDrawing(strokes);
  }

  private passages(thing: Thing, field: Field | undefined): readonly NotedPassage[] {
    return entriesOf(field).flatMap((entry) => {
      const fields = this.fieldsOf(entry, "“about”", ["scene", "passage", "checked", "mark"]);
      const { line } = entry;
      const scene = fields.get("scene");
      if (!scene) {
        this.note(line, "A note on a passage names no scene.", "It was left out.");
        return [];
      }
      const found = this.refer(scene.value, ["scene"], "The idea is about no scene.");
      if (!found) return [];
      return {
        id: this.highlightOf(thing, entry),
        scene: found.id,
        words: this.text(fields, "passage", line),
        ...(fields.has("checked") && { checked: this.text(fields, "checked", line) }),
      };
    });
  }

  /** The id of a passage. Two that name the same highlight would share it, so one gets its own. */
  private highlightOf(thing: Thing, entry: Value): string {
    const known = this.highlights.get(markOf(thing.definition.name, entry));
    if (known?.entry === entry) return known.id;
    this.note(entry.line, "Two passages have the same highlight.", "The first one has it.");
    const id = newId(this.ids);
    this.ids.add(id);
    return id;
  }

  private hub(field: Field | undefined): HubWords {
    if (!field) return FIRST_HUB;
    const fields = this.fieldsOf(field.value, "The hub", [...CIRCLES, "hidden"]);
    const words = (circle: Circle): readonly string[] => {
      const first = FIRST_HUB[circle];
      const own = fields.get(circle);
      if (!own) {
        this.note(field.line, `The hub has no “${circle}”.`, "It has the words it began with.");
        return first;
      }
      const entries = this.entries(own);
      if (entries.length !== first.length) {
        this.note(
          own.line,
          `“${circle}” needs ${first.length} words, and has ${entries.length}.`,
          entries.length > first.length
            ? "The rest was left out."
            : "The missing ones are the first ones of the app.",
        );
      }
      return first.map((word, i) => {
        const entry = entries.at(i);
        if (entry?.kind === "text") return entry.text;
        if (entry) this.note(entry.line, `A word of “${circle}” isn't text.`, `It is “${word}”.`);
        return word;
      });
    };
    const hidden = this.entries(fields.get("hidden")).flatMap((entry) => {
      const circle = CIRCLES.find((each) => entry.kind === "text" && entry.text === each);
      if (!circle) this.wrong(entry.line, "hidden");
      return circle ?? [];
    });
    return cleanHub({
      inner: words("inner"),
      middle: words("middle"),
      outer: words("outer"),
      hidden,
    });
  }

  /** The things of a kind in a list, and those that it doesn't name. */
  private listed(kind: Kind, field: Field | undefined): readonly Thing[] {
    const things = this.named(kind, field);
    return [...things, ...this.unlisted(kind, things)];
  }

  private unlisted(kind: Kind, listed: readonly Thing[]): readonly Thing[] {
    const things: Thing[] = [];
    for (const thing of this.things.values()) {
      if (thing.kind !== kind || listed.includes(thing)) continue;
      const { name, line } = thing.definition;
      this.note(line, `The story doesn't list ${name}.`, "It is at the end of its list.");
      things.push(thing);
    }
    return things;
  }

  private named(
    kind: Kind,
    field: Field | undefined,
    elsewhere: readonly Thing[] = [],
  ): readonly Thing[] {
    const things: Thing[] = [];
    for (const entry of this.entries(field)) {
      const thing = this.refer(entry, [kind], "It was left out.");
      if (!thing) continue;
      if (things.includes(thing) || elsewhere.includes(thing)) {
        this.note(entry.line, `${thing.definition.name} is listed twice.`, "The first one counts.");
      } else {
        things.push(thing);
      }
    }
    return things;
  }

  /** The thing that a name stands for. */
  private refer(value: Value, kinds: readonly Kind[], otherwise: string): Thing | null {
    if (value.kind !== "name") {
      this.note(value.line, "The name of a definition belongs here.", otherwise);
      return null;
    }
    const thing = this.things.get(value.name);
    if (!thing) {
      this.note(value.line, `${value.name} isn't defined.`, otherwise);
      return null;
    }
    if (!kinds.includes(thing.kind)) {
      this.note(value.line, `${value.name} is something else.`, otherwise);
      return null;
    }
    return thing;
  }

  private fieldsOf(value: Value, name: string, known: readonly string[]): Map<string, Field> {
    const fields = new Map<string, Field>();
    if (value.kind !== "object") {
      this.note(value.line, `${name} isn't an object in { }.`, "It was read as an empty one.");
      return fields;
    }
    for (const field of value.fields) {
      if (!known.includes(field.name)) {
        this.note(field.line, `${name} can't have “${field.name}”.`, "It was left out.");
      } else if (fields.has(field.name)) {
        this.note(field.line, `${name} has “${field.name}” twice.`, "The first one counts.");
      } else {
        fields.set(field.name, field);
      }
    }
    return fields;
  }

  private entries(field: Field | undefined): readonly Value[] {
    if (!field) return [];
    if (field.value.kind === "list") return field.value.entries;
    this.wrong(field.line, field.name);
    return [];
  }

  /** A text that has to be there. */
  private text(fields: ReadonlyMap<string, Field>, name: string, line: number): string {
    if (!fields.has(name)) this.note(line, `“${name}” is missing.`, "It is empty.");
    return this.optional(fields, name);
  }

  private optional(fields: ReadonlyMap<string, Field>, name: string): string {
    const field = fields.get(name);
    if (!field) return "";
    if (field.value.kind === "text") return field.value.text;
    this.wrong(field.line, name);
    return "";
  }

  /** Only the texts of a scene can have the highlights of notes. */
  private richText(
    fields: ReadonlyMap<string, Field>,
    name: string,
    scene: string | null = null,
  ): RichText {
    return cleanRichText(this.optional(fields, name), {
      passages: (mark) => {
        const passage = this.highlights.get(mark);
        if (scene !== null && passage && isAbout(passage.entry, scene)) return passage.id;
        const line = fields.get(name)?.line;
        if (scene !== null && line !== undefined) {
          this.note(line, `${mark} isn't a note on ${scene}.`, "Its highlight was left out.");
        }
        return null;
      },
    });
  }

  private color(fields: ReadonlyMap<string, Field>, result: string): Color | null {
    const field = fields.get("color");
    if (!field) return null;
    const { value } = field;
    const color = value.kind === "text" ? value.text.toLowerCase() : "";
    if (isColor(color)) return color;
    this.note(field.line, "“color” isn't a colour such as #d8eed8.", result);
    return null;
  }

  private oneOf<Word extends string>(
    field: Field | undefined,
    words: readonly Word[],
    result?: string,
  ): Word | undefined {
    if (!field) return undefined;
    const { value } = field;
    const word = words.find((each) => value.kind === "text" && value.text === each);
    if (word === undefined) this.wrong(field.line, field.name, result);
    return word;
  }

  private name(fields: ReadonlyMap<string, Field>, otherwise: string, line: number): string {
    const name = cleanName(this.optional(fields, "name"));
    if (name !== "") return name;
    const at = fields.get("name")?.line ?? line;
    this.note(at, `A ${otherwise.toLowerCase()} needs a name.`, `It is “${otherwise}”.`);
    return otherwise;
  }

  /** A name that no other thing in `names` has, with a number if need be. */
  private ownName(name: string, names: string[], line: number): string {
    let own = name;
    for (let n = 2; names.some((other) => sameName(other, own)); n++) own = `${name} ${n}`;
    if (own !== name) this.note(line, `Another one is called “${name}”.`, `This is “${own}”.`);
    names.push(own);
    return own;
  }

  private wrong(line: number, name: string, result = "It was left out."): void {
    this.note(line, `“${name}” isn't what it should be.`, result);
  }

  /** The chapter, tag, scene, idea or picture whose definition a line is in, unless that isn't clear. */
  private thingAt(line: number): string | null {
    if (this.definitions.filter((definition) => definition.line === line).length > 1) return null;
    const at = this.definitions.findLast((definition) => definition.line <= line);
    const kind = KINDS.find((each) => TYPE_NAMES[each] === at?.type);
    if (!at || !kind || at.value.kind !== "object") return null;
    // It has no name of its own.
    if (kind === "picture") return "A picture";
    const field = at.value.fields.find(({ name }) => name === "title" || name === "name");
    const name = field?.value.kind === "text" ? field.value.text.trim() : "";
    return `${TYPE_NAMES[kind]} “${name === "" ? "Untitled" : name}”`;
  }

  private note(line: number, problem: string, result: string): void {
    this.mistakes.push({ line, thing: this.thingAt(line), problem, result });
  }
}

/** What an idea is a note on, which can stand alone or in a list. */
function entriesOf(field: Field | undefined): readonly Value[] {
  if (!field) return [];
  return field.value.kind === "list" ? field.value.entries : [field.value];
}

/** The name of the highlight of a passage, which is that of its idea unless it says so. */
function markOf(idea: string, passage: Value): string {
  const mark = passage.kind === "object" && passage.fields.find(({ name }) => name === "mark");
  return mark && mark.value.kind === "text" ? mark.value.text : idea;
}

/** Whether a passage says that it is in the scene with a name. */
function isAbout(passage: Value, scene: string): boolean {
  const named =
    passage.kind === "object" && passage.fields.find(({ name }) => name === "scene")?.value;
  return named !== false && named?.kind === "name" && named.name === scene;
}
