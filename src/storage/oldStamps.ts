/*
 * Until a stamp was a link to a tag, each scene had a list of its stamps. Files, copies and kept
 * steps of Undo from then still have it. It is turned into links here, whenever one of those is read,
 * and nothing is written in the old way any more.
 */
import { cleanName } from "../model/names.ts";
import { STAMPS, type StampKind } from "../model/stampKinds.ts";
import type { Story, TagLink } from "../model/story.ts";
import { INTENSITY } from "../model/tagLinks.ts";
import { withStampTag } from "../model/utilityTags.ts";

/** One stamp in such a list, which had one of each kind at most. */
export interface OldStamp {
  readonly kind: StampKind;
  /** Only on the kind "words", and they could be empty there. */
  readonly words: string;
}

/** The stamps that scenes had, by the ids of the scenes. */
export type OldStamps = ReadonlyMap<string, readonly OldStamp[]>;

/**
 * Only kinds that a scene has get a tag, so what the author removed stays away. The same story gives
 * the same each time, as Undo expects of a story that it knows.
 */
export function stampsAsLinks(story: Story, old: OldStamps): Story {
  return STAMPS.reduce((now, kind) => {
    const words = new Map(
      [...old].flatMap(([scene, stamps]) =>
        stamps.filter((stamp) => stamp.kind === kind).map((stamp) => [scene, stamp.words] as const),
      ),
    );
    if (words.size === 0) return now;
    // A scene can have had the tag as well. Then the words of both stay.
    return linkStamp(now, kind, [...words.keys()], (own, scene) =>
      [...new Set([own, words.get(scene) ?? ""])].filter((each) => each !== "").join("; "),
    );
  }, story);
}

/**
 * Links scenes to the tag for a kind of stamp, which is made if the story has none. A link that is
 * there keeps its intensity and its role. `wordsOf` gets the words that it has.
 */
function linkStamp(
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
    const words = kind === "words" ? cleanName(wordsOf(before, scene.id)) : "";
    const link: TagLink = words === "" ? rest : { ...rest, words };
    const tags = old
      ? scene.tags.map((each) => (each === old ? link : each))
      : [...scene.tags, link];
    return { ...scene, tags };
  });
  return { ...now, scenes };
}
