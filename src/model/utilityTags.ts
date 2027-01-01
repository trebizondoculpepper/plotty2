import { sameName } from "./names.ts";
import { toRichText } from "./richText.ts";
import { STAMP_LOOKS, STAMPS, type StampKind } from "./stampKinds.ts";
import { idsIn, type Story, type Tag, type TagLink } from "./story.ts";
import { addTag, isTextStamp } from "./tags.ts";

/** What each is for, until the author gives it another meaning. */
const PURPOSES: Readonly<Record<StampKind, string>> = {
  question: "Something here is still open.",
  fix: "Something here must change.",
  keep: "This works. Leave it as it is.",
  star: "A favourite, or a moment that matters most.",
  rewrite: "The idea is right, and the words need another go.",
  words: "A remark on the scene, such as “too slow”.",
};

/** The tag that stands for a stamp, as it is before the author changes anything. */
export function usualTag(stamp: StampKind, id: string): Tag {
  const { name, sign } = STAMP_LOOKS[stamp];
  return {
    ...{ id, name, type: "utility", stamp, icon: sign, color: null, otherNames: [], notes: "" },
    description: toRichText(PURPOSES[stamp]),
  };
}

/**
 * Gives a story that begins the six tags that stand for the stamps. From then on they are the
 * author's own, so this is never done to a story that is opened again. A tag that has one of the
 * names already stays as it is.
 */
export function withUtilityTags(story: Story): Story {
  return STAMPS.reduce((now, stamp) => {
    const edit = addTag(now, STAMP_LOOKS[stamp].name, "utility");
    if (!edit.ok || edit.story === now) return now;
    return { ...now, tags: [...now.tags, usualTag(stamp, edit.thing.id)] };
  }, story);
}

/** Whether all of the six are stamps of the story, whatever they are called by now. */
export function hasSix({ tags }: Pick<Story, "tags">): boolean {
  return STAMPS.every((kind) =>
    tags.some(({ stamp, type }) => stamp === kind && type === "utility"),
  );
}

/** Gives a story those of the six that it has not, when its author asks for them. */
export function addSix(story: Story): Story {
  return STAMPS.reduce((now, kind) => withStampTag(now, kind).story, story);
}

/**
 * The tag for a kind of stamp. It is known by its mark and never by its name. One that only has the
 * name is the author's and something else, so the new one gets another name beside it. A tag whose
 * type the author changed keeps all but the mark. The same story always gives the same.
 */
export function withStampTag(
  story: Story,
  kind: StampKind,
): { readonly story: Story; readonly tag: Tag } {
  const marked = story.tags.find(({ stamp }) => stamp === kind);
  if (marked?.type === "utility") return { story, tag: marked };
  const rest = marked ? withoutMark(story, marked) : story;
  const ids = new Set(idsIn(rest));
  const id = firstFree(`stamp_${kind}`, (each) => !ids.has(each), "", "");
  const tag = usualTag(kind, id);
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
