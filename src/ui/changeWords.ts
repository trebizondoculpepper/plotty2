import { allChapters, partOf } from "../model/placement.ts";
import { GUIDES } from "../guides.ts";
import { stampKinds } from "../model/stampLinks.ts";
import type { Chapter, Idea, Scene, Story, Tag } from "../model/story.ts";
import { picturedNames } from "../model/pictures.ts";
import { chapterTitle, ideaWords, sceneTitle } from "../model/titles.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterMoveWords, moveWords } from "./sceneMoves.ts";
import { count, listed } from "./words.ts";

interface Thing {
  readonly id: string;
}

/** One kind of thing in a story, with the names of its parts for an author. */
interface Kind<Each extends Thing> {
  readonly of: (story: Story) => readonly Each[];
  /** "scene". */
  readonly one: string;
  /** Null for one without a name. */
  readonly nameOf: (thing: Each, story: Story) => string | null;
  /** The words are a function where they depend on what changed in the part. */
  readonly parts: readonly (readonly [
    keyof Each,
    string | ((was: Each, is: Each) => readonly string[]),
  ])[];
}

/**
 * What the words are for. "said" is for a screen reader after Undo or Redo, where others see it.
 * The list of what was done has "logged" for a change and "turned" for Undo and Redo. It keeps
 * titles and no texts, and so an idea has no name there.
 */
type Manner = "said" | "logged" | "turned";

/** What is different after a change: "“Ash” is back.", "The précis of “Ash” changed.". */
export function changeWords(before: Story, after: Story, manner: Manner = "said"): string {
  if (isOther(before, after)) {
    const title = after.title.trim();
    return `The story ${title === "" ? "without a title" : `“${title}”`} is open.`;
  }
  // An empty chapter that comes or goes with the last one of the book explains nothing.
  const crossed = allChapters(after).filter(
    ({ id }) => ![null, partOf(after, id)].includes(partOf(before, id)),
  );
  if (crossed.length > 0) {
    return crossed.map((chapter) => chapterMoveWords(after, chapter)).join(" ");
  }
  const scenes = changesOf<Scene>(before, after, manner, {
    of: ({ scenes: all }) => all,
    one: "scene",
    nameOf: sceneTitle,
    parts: [
      ["title", "title"],
      ["color", "colour"],
      ["precis", "précis"],
      ["text", "main text"],
      ["tags", (was, is) => tagsOrStamps([...before.tags, ...after.tags], was, is)],
      ["importance", "importance"],
      ["target", "target"],
    ],
  });
  const lists = [
    changesOf<Chapter>(before, after, manner, {
      of: allChapters,
      one: divisionOf(after).one,
      nameOf: chapterTitle,
      parts: [
        ["title", "title"],
        ["color", "colour"],
      ],
    }),
    scenes,
    changesOf<Tag>(before, after, manner, {
      of: ({ tags }) => tags,
      one: "tag",
      nameOf: ({ name }) => name,
      parts: [
        ["name", "name"],
        ["type", "type"],
        ["icon", "icon"],
        ["description", "description"],
        ["color", "colour"],
        ["otherNames", "other names"],
        ["notes", "notes"],
      ],
    }),
    changesOf<Idea>(before, after, manner, {
      of: ({ ideas }) => ideas,
      one: "idea",
      nameOf: (idea) => {
        if (manner !== "said") return null;
        return ideaWords(idea).trim() === "" ? "Sketch" : ideaWords(idea);
      },
      parts: [
        ["text", "words"],
        ["type", "type"],
        ["x", "place"],
        ["y", "place"],
        ["where", "place"],
        ["reason", "place"],
        ["tags", "tags"],
        ["became", "links"],
        ["belongsTo", "links"],
        ["color", "colour"],
        ["drawing", "sketch"],
      ],
    }),
  ];
  // What came or went explains the rest, such as the tags of a scene when a tag is back.
  const cameOrWent = lists.flatMap((list) => list.cameOrWent);
  if (cameOrWent.length > 0) {
    // Stamping makes the tag if the story has none, and then the author did more than that.
    return [...cameOrWent, ...(stampCameOrWent(before, after) ? scenes.changed : [])].join(" ");
  }
  const said = [
    ...(before.title === after.title ? [] : ["The title of the story changed."]),
    ...(before.synopsis === after.synopsis ? [] : ["The synopsis of the story changed."]),
    ...(before.kind === after.kind && before.hub === after.hub
      ? []
      : ["The settings of the story changed."]),
    ...(before.guide === after.guide ? [] : [`Story structure guidance is ${guideName(after)}.`]),
    ...movesOf(before, after),
    ...lists.flatMap(({ changed }) => changed),
    ...picturesFor(before, after),
    ...picturesThat(before, after, manner),
    ...(before.links === after.links ? [] : ["The links between ideas changed."]),
  ];
  return said.length > 0 ? said.join(" ") : "The story changed.";
}

/** Whether one of the tags that are stamps is only in one of the two, and every scene is in both. */
function stampCameOrWent(before: Story, after: Story): boolean {
  const ids = ({ tags }: Story) => [...stampKinds(tags).keys()].toSorted(byText);
  const scenes = (story: Story) => story.scenes.map(({ id }) => id).toSorted(byText);
  return !isSame(ids(before), ids(after)) && isSame(scenes(before), scenes(after));
}

const byText = (a: string, b: string) => a.localeCompare(b, "en");

/** Which of a scene's links changed: those to tags that show as stamps, others, or both. */
function tagsOrStamps(tags: readonly Tag[], was: Scene, is: Scene): readonly string[] {
  const kinds = stampKinds(tags);
  const links = ({ tags: all }: Scene, areStamps: boolean) =>
    all.filter(({ tag }) => kinds.has(tag) === areStamps);
  const isSame = (areStamps: boolean) => {
    const [old, now] = [links(was, areStamps), links(is, areStamps)];
    return old.length === now.length && old.every((link, i) => link === now[i]);
  };
  if (isSame(true)) return ["tags"];
  return isSame(false) ? ["stamps"] : ["tags", "stamps"];
}

/** Which scenes have another picture that stands for them. */
function picturesFor(before: Story, after: Story): readonly string[] {
  if (before.pictures === after.pictures) return [];
  const chosen = ({ pictures }: Story) =>
    new Map(pictures.filter((each) => each.standsForScene).map(({ of, id }) => [of, id]));
  const [was, is] = [chosen(before), chosen(after)];
  return after.scenes
    .filter(({ id }) => was.get(id) !== is.get(id))
    .map((scene) => `The picture for “${sceneTitle(scene)}” changed.`);
}

/** Pictures that came, went or have another name, by what they are of. */
function picturesThat(before: Story, after: Story, manner: Manner): readonly string[] {
  if (before.pictures === after.pictures) return [];
  const only = (here: Story, there: Story) => {
    const others = new Set(there.pictures.map(({ id }) => id));
    return here.pictures.filter(({ id }) => !others.has(id)).map(({ id }) => id);
  };
  const [come, gone] = [only(after, before), only(before, after)];
  const names = new Map(before.pictures.map(({ id, name }) => [id, name]));
  const isLogged = manner === "logged";
  const what = (story: Story, ids: readonly string[], words: string) => {
    if (ids.length === 0) return [];
    const verb = isLogged ? (ids.length === 1 ? "was" : "were") : ids.length === 1 ? "is" : "are";
    // An idea is known by its words, which only a message that goes again may hold.
    const of =
      manner !== "said"
        ? ""
        : ` of ${listed(picturedNames(story, ids).map((name) => `“${name}”`))}`;
    return [
      `${ids.length === 1 ? "A picture" : count(ids.length, "picture")}${of} ${verb} ${words}.`,
    ];
  };
  return [
    ...what(after, come, isLogged ? "added" : "back"),
    ...what(before, gone, isLogged ? "deleted" : "gone"),
    ...(after.pictures.some(({ id, name }) => names.has(id) && names.get(id) !== name)
      ? ["The name of a picture changed."]
      : []),
  ];
}

function guideName({ guide }: Story): string {
  return guide === null ? "off" : GUIDES[guide].name;
}

/** Loading or beginning puts another story in place of the one that was open. */
function isOther(before: Story, after: Story): boolean {
  const own = new Set(allChapters(before).map(({ id }) => id));
  const now = allChapters(after);
  return own.size > 0 && now.length > 0 && !now.some(({ id }) => own.has(id));
}

function changesOf<Each extends Thing>(
  before: Story,
  after: Story,
  manner: Manner,
  kind: Kind<Each>,
) {
  const [old, now] = [kind.of(before), kind.of(after)];
  if (old === now) return { cameOrWent: [], changed: [] };
  const was = new Map(old.map((thing) => [thing.id, thing]));
  const is = new Set(now.map(({ id }) => id));
  const come = now.filter(({ id }) => !was.has(id)).map((thing) => kind.nameOf(thing, after));
  const gone = old.filter(({ id }) => !is.has(id)).map((thing) => kind.nameOf(thing, before));
  const changed = now.flatMap((thing) => {
    const earlier = was.get(thing.id);
    if (!earlier || earlier === thing) return [];
    const words = kind.parts.flatMap(([part, name]) =>
      Object.is(earlier[part], thing[part])
        ? []
        : typeof name === "string"
          ? [name]
          : name(earlier, thing),
    );
    if (words.length === 0) return [];
    return [{ name: kind.nameOf(thing, after), words: listed([...new Set(words)]) }];
  });
  const isLogged = manner === "logged";
  const what = (names: readonly (string | null)[]) => {
    const [name] = names;
    if (names.length > 1) return `${count(names.length, kind.one)} ${isLogged ? "were" : "are"}`;
    if (name === null) return `An ${kind.one} ${isLogged ? "was" : "is"}`;
    return isLogged ? `The ${kind.one} “${name}” was` : `“${name}” is`;
  };
  const [first] = changed;
  return {
    cameOrWent: [
      ...(come.length > 0 ? [`${what(come)} ${isLogged ? "added" : "back"}.`] : []),
      ...(gone.length > 0 ? [`${what(gone)} ${isLogged ? "deleted" : "gone"}.`] : []),
    ],
    changed:
      changed.length === 0
        ? []
        : changed.length === 1
          ? [
              `The ${first.words} of ${first.name === null ? `an ${kind.one}` : `“${first.name}”`} changed.`,
            ]
          : [`${count(changed.length, kind.one)} changed.`],
  };
}

/** Scenes and chapters that are somewhere else, when none came or went. */
function movesOf(before: Story, after: Story): readonly string[] {
  const said: string[] = [];
  const ids = (things: readonly Thing[]) => things.map(({ id }) => id);
  if (!isSame(ids(allChapters(before)), ids(allChapters(after)))) {
    said.push(`The order of the ${divisionOf(after).many} changed.`);
  }
  const moved = movedScenes(before.scenes, after.scenes);
  if (moved === "many") said.push("The order of the scenes changed.");
  else if (moved.length > 0) said.push(moveWords(before, after, moved));
  return said;
}

/** The scenes that moved, or "many" when it can't be told which ones did. */
function movedScenes(
  before: readonly Scene[],
  after: readonly Scene[],
): readonly string[] | "many" {
  const was = new Map(before.map(({ id, chapter }) => [id, chapter]));
  const elsewhere = after.filter(({ id, chapter }) => was.get(id) !== chapter).map(({ id }) => id);
  if (elsewhere.length > 0) return elsewhere;
  const [old, now] = [before.map(({ id }) => id), after.map(({ id }) => id)];
  if (isSame(old, now)) return [];
  const without = (list: readonly string[], id: string) => list.filter((other) => other !== id);
  // Two neighbours that changed places could each have moved. Either is true.
  const one = now.find((id) => isSame(without(old, id), without(now, id)));
  return one === undefined ? "many" : [one];
}

const isSame = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i]);
