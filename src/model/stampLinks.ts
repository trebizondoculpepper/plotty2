/*
 * The six stamps, as the window "Stamps" and the marks on scenes know them. A scene has one exactly
 * when it is linked to the tag that stands for it. Nothing else says so.
 */
import { sameName } from "./names.ts";
import { newStamp, STAMPS, type Stamp, type StampKind } from "./stamps.ts";
import { idsIn, type Scene, type Story, type StoryEdit, type Tag, type TagLink } from "./story.ts";
import { INTENSITY } from "./tagLinks.ts";
import { isTextStamp } from "./tags.ts";
import { stampTag } from "./utilityTags.ts";

type Tags = readonly Tag[];

/** By the list of tags, since every scene asks. */
const known = new WeakMap<Tags, ReadonlyMap<string, StampKind>>();

/** Which tags stand for one of the six, by their ids. With another type a tag is none. */
export function stampKinds(tags: Tags): ReadonlyMap<string, StampKind> {
  const kinds =
    known.get(tags) ??
    new Map(
      tags.flatMap(({ id, type, stamp }) =>
        stamp !== undefined && type === "utility" ? [[id, stamp] as const] : [],
      ),
    );
  known.set(tags, kinds);
  return kinds;
}

/** The stamps on a scene, one of each kind at most, in the order in which they show everywhere. */
export function stampsOf(
  { tags }: Pick<Story, "tags">,
  { tags: links }: Pick<Scene, "tags">,
): readonly Stamp[] {
  const kinds = stampKinds(tags);
  const own = links.flatMap(({ tag, words }) => {
    const kind = kinds.get(tag);
    return kind === undefined ? [] : [newStamp(kind, words)];
  });
  return own.sort((a, b) => STAMPS.indexOf(a.kind) - STAMPS.indexOf(b.kind));
}

export function hasStamp(
  story: Pick<Story, "tags">,
  scene: Pick<Scene, "tags">,
  kind: StampKind,
): boolean {
  return stampsOf(story, scene).some((stamp) => stamp.kind === kind);
}

/** Puts a stamp on scenes. One of its kind that is there stays, and gets the words. */
export function putStamp(story: Story, ids: readonly string[], stamp: Stamp): StoryEdit<null> {
  const { kind, words } = newStamp(stamp.kind, stamp.words);
  if (isMissing(story, ids)) return { ok: false, problem: "missing" };
  const isThere = ({ id, tags }: Scene) =>
    !ids.includes(id) ||
    stampsOf(story, { tags }).some((each) => each.kind === kind && each.words === words);
  if (story.scenes.every(isThere)) return { ok: true, story, thing: null };
  return { ok: true, story: linkStamp(story, kind, ids, () => words), thing: null };
}

/** Puts a stamp on those of the scenes that have none of its kind. */
export function addStamp(story: Story, ids: readonly string[], stamp: Stamp): StoryEdit<null> {
  const having = story.scenes.filter((scene) => hasStamp(story, scene, stamp.kind));
  const lacking = ids.filter((id) => !having.some((scene) => scene.id === id));
  return putStamp(story, lacking, stamp);
}

export function removeStamp(
  story: Story,
  ids: readonly string[],
  kind: StampKind,
): StoryEdit<null> {
  if (isMissing(story, ids)) return { ok: false, problem: "missing" };
  const now = unstamped(story, ({ id }, each) => ids.includes(id) && each === kind);
  return { ok: true, story: now, thing: null };
}

/** Whether all of the scenes have the stamp. Without words, one with any words is the same. */
export function allHaveStamp(
  story: Pick<Story, "tags">,
  scenes: readonly Scene[],
  stamp: Stamp,
): boolean {
  const { kind, words } = newStamp(stamp.kind, stamp.words);
  return scenes.every((scene) =>
    stampsOf(story, scene).some(
      (each) => each.kind === kind && (words === "" || words === each.words),
    ),
  );
}

/**
 * What choosing a stamp for scenes does: it puts it on, or takes it off if all of them have it.
 * A stamp with other words takes the place of the old one. One without words leaves these.
 */
export function clickStamp(
  story: Story,
  ids: readonly string[],
  stamp: Stamp,
): StoryEdit<"put" | "removed"> {
  const scenes = story.scenes.filter(({ id }) => ids.includes(id));
  const isOff = allHaveStamp(story, scenes, stamp);
  const put = newStamp(stamp.kind, stamp.words).words === "" ? addStamp : putStamp;
  const edit = isOff ? removeStamp(story, ids, stamp.kind) : put(story, ids, stamp);
  return edit.ok ? { ...edit, thing: isOff ? "removed" : "put" } : edit;
}

/** Takes the six off every scene. Their tags stay. */
export function clearStamps(story: Story): Story {
  return unstamped(story, () => true);
}

export function countStamps(story: Story): number {
  return story.scenes.reduce((sum, scene) => sum + stampsOf(story, scene).length, 0);
}

/**
 * Links scenes to the tag for a kind of stamp, which is made if the story has none. A link that is
 * there keeps its intensity and its role. `wordsOf` gets the words that it has.
 */
export function linkStamp(
  story: Story,
  kind: StampKind,
  ids: readonly string[],
  wordsOf: (old: string, scene: string) => string,
): Story {
  const { story: now, tag } = withStampTag(story, kind);
  const scenes = now.scenes.map((scene) => {
    if (!ids.includes(scene.id)) return scene;
    const old = scene.tags.find((link) => link.tag === tag.id);
    const { words: before = "", ...rest } = old ?? {
      ...{ tag: tag.id, intensity: INTENSITY.initial, role: "" },
    };
    const words = newStamp(kind, wordsOf(before, scene.id)).words;
    const link: TagLink = words === "" ? rest : { ...rest, words };
    const tags = old
      ? scene.tags.map((each) => (each === old ? link : each))
      : [...scene.tags, link];
    return { ...scene, tags };
  });
  return { ...now, scenes };
}

/**
 * The tag for a kind of stamp. It is known by its mark and never by its name. One that only has the
 * name is the author's and something else, so the new one gets another name beside it. A tag whose
 * type the author changed keeps all but the mark. The same story always gives the same.
 */
function withStampTag(story: Story, kind: StampKind): { readonly story: Story; readonly tag: Tag } {
  const marked = story.tags.find(({ stamp }) => stamp === kind);
  if (marked?.type === "utility") return { story, tag: marked };
  const rest = marked ? withoutMark(story, marked) : story;
  const ids = new Set(idsIn(rest));
  const id = firstFree(`stamp_${kind}`, (each) => !ids.has(each), "", "");
  const tag = stampTag(kind, id);
  const isFree = (name: string) => !rest.tags.some((other) => sameName(other.name, name));
  const name = isFree(tag.name) ? tag.name : firstFree(`${tag.name} (stamp`, isFree, " ", ")");
  const named = { ...tag, name };
  return { story: { ...rest, tags: [...rest.tags, named] }, tag: named };
}

/** With a number from 2 on behind it where that is needed. */
function firstFree(
  start: string,
  isFree: (each: string) => boolean,
  gap: string,
  end: string,
): string {
  let each = start + end;
  for (let n = 2; !isFree(each); n++) each = `${start}${gap}${n}${end}`;
  return each;
}

/** Its links can have no words then, and these are kept beside what the tag does in the scene. */
function withoutMark(story: Story, marked: Tag): Story {
  const { stamp: _, ...tag } = marked;
  const tags = story.tags.map((each) => (each === marked ? tag : each));
  if (!isTextStamp(marked)) return { ...story, tags };
  const scenes = story.scenes.map((scene) =>
    scene.tags.some((link) => link.tag === tag.id && link.words !== undefined)
      ? { ...scene, tags: scene.tags.map((link) => (link.tag === tag.id ? inRole(link) : link)) }
      : scene,
  );
  return { ...story, tags, scenes };
}

function inRole({ words = "", ...link }: TagLink): TagLink {
  return { ...link, role: [link.role, words].filter((each) => each !== "").join("; ") };
}

/** The same story when nothing goes, so that Undo has no step for it. */
function unstamped(story: Story, goes: (scene: Scene, kind: StampKind) => boolean): Story {
  const kinds = stampKinds(story.tags);
  let isSame = true;
  const scenes = story.scenes.map((scene) => {
    const tags = scene.tags.filter(({ tag }) => {
      const kind = kinds.get(tag);
      return kind === undefined || !goes(scene, kind);
    });
    if (tags.length === scene.tags.length) return scene;
    isSame = false;
    return { ...scene, tags };
  });
  return isSame ? story : { ...story, scenes };
}

const isMissing = ({ scenes }: Story, ids: readonly string[]) =>
  ids.some((id) => !scenes.some((scene) => scene.id === id));
