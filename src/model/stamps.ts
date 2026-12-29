import { cleanName } from "./names.ts";
import type { Scene, Story, StoryEdit } from "./story.ts";

/** The kinds of stamps, in the order in which they show everywhere. */
export const STAMPS = ["question", "fix", "keep", "star", "rewrite", "words"] as const;
export type StampKind = (typeof STAMPS)[number];

/** A small mark on a scene. The author decides what each kind means. */
export interface Stamp {
  readonly kind: StampKind;
  /** The author's own, on the kind "words". They can be empty there, and always are elsewhere. */
  readonly words: string;
}

/** What each kind is called, and the sign on it. */
export const STAMP_LOOKS: Readonly<
  Record<StampKind, { readonly name: string; readonly sign: string }>
> = {
  question: { name: "Question", sign: "?" },
  fix: { name: "Fix", sign: "!" },
  keep: { name: "Keep", sign: "✓" },
  star: { name: "Star", sign: "★" },
  rewrite: { name: "Rewrite", sign: "↻" },
  words: { name: "Text", sign: "Aa" },
};

export function newStamp(kind: StampKind, words = ""): Stamp {
  return { kind, words: kind === "words" ? cleanName(words) : "" };
}

/** Its name for a screen reader and for the pointer. */
export function stampName({ kind, words }: Stamp): string {
  return words === "" ? STAMP_LOOKS[kind].name : words;
}

/** A title with the stamps, for a drawing where a screen reader gets nothing but one name. */
export function withStamps(title: string, stamps: readonly Stamp[]): string {
  if (stamps.length === 0) return title;
  return `${title}, stamps: ${stamps.map(stampName).join(", ")}`;
}

export function hasStamp({ stamps }: Pick<Scene, "stamps">, kind: StampKind): boolean {
  return stamps.some((stamp) => stamp.kind === kind);
}

/** The stamps with another one, in place of one of its kind. */
export function withStamp(stamps: readonly Stamp[], stamp: Stamp): readonly Stamp[] {
  const all = [...stamps.filter(({ kind }) => kind !== stamp.kind), stamp];
  return STAMPS.flatMap((kind) => all.filter((each) => each.kind === kind));
}

/** Puts a stamp on scenes, in place of one of its kind. */
export function putStamp(story: Story, ids: readonly string[], stamp: Stamp): StoryEdit<null> {
  const clean = newStamp(stamp.kind, stamp.words);
  return change(story, ids, ({ stamps }) =>
    stamps.some(({ kind, words }) => kind === clean.kind && words === clean.words)
      ? stamps
      : withStamp(stamps, clean),
  );
}

/** Puts a stamp on those of the scenes that have none of its kind. */
export function addStamp(story: Story, ids: readonly string[], stamp: Stamp): StoryEdit<null> {
  const having = story.scenes.filter((scene) => hasStamp(scene, stamp.kind)).map(({ id }) => id);
  return putStamp(
    story,
    ids.filter((id) => !having.includes(id)),
    stamp,
  );
}

export function removeStamp(
  story: Story,
  ids: readonly string[],
  kind: StampKind,
): StoryEdit<null> {
  return change(story, ids, (scene) =>
    hasStamp(scene, kind) ? scene.stamps.filter((stamp) => stamp.kind !== kind) : scene.stamps,
  );
}

/**
 * What a click with a stamp does: it puts it on, or takes it off if it is there. A stamp with
 * other words takes the place of the old one.
 */
export function clickStamp(story: Story, id: string, stamp: Stamp): StoryEdit<"put" | "removed"> {
  const { kind, words } = newStamp(stamp.kind, stamp.words);
  const old = story.scenes
    .find((scene) => scene.id === id)
    ?.stamps.find((each) => each.kind === kind);
  const isOff = old !== undefined && (words === "" || words === old.words);
  const edit = isOff ? removeStamp(story, [id], kind) : putStamp(story, [id], { kind, words });
  return edit.ok ? { ...edit, thing: isOff ? "removed" : "put" } : edit;
}

export function clearStamps(story: Story): Story {
  const scenes = story.scenes.map((scene) =>
    scene.stamps.length === 0 ? scene : { ...scene, stamps: [] },
  );
  return { ...story, scenes };
}

export function countStamps({ scenes }: Story): number {
  return scenes.reduce((sum, { stamps }) => sum + stamps.length, 0);
}

/** The same story when nothing is different, so that Undo has no step for it. */
function change(
  story: Story,
  ids: readonly string[],
  stampsOf: (scene: Scene) => readonly Stamp[],
): StoryEdit<null> {
  if (ids.some((id) => !story.scenes.some((scene) => scene.id === id))) {
    return { ok: false, problem: "missing" };
  }
  let isSame = true;
  const scenes = story.scenes.map((scene) => {
    const stamps = ids.includes(scene.id) ? stampsOf(scene) : scene.stamps;
    if (stamps === scene.stamps) return scene;
    isSame = false;
    return { ...scene, stamps };
  });
  return { ok: true, story: isSame ? story : { ...story, scenes }, thing: null };
}
