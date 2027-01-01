import { toRichText } from "./richText.ts";
import { STAMP_LOOKS, STAMPS, type StampKind } from "./stamps.ts";
import type { Story, Tag } from "./story.ts";
import { addTag } from "./tags.ts";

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
export function stampTag(stamp: StampKind, id: string): Tag {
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
    return { ...now, tags: [...now.tags, stampTag(stamp, edit.thing.id)] };
  }, story);
}
