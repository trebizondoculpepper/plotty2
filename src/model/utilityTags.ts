import { toRichText } from "./richText.ts";
import { STAMP_LOOKS, STAMPS, type StampKind } from "./stamps.ts";
import type { Story } from "./story.ts";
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

/**
 * Gives a story that begins the six tags that stand for the stamps. From then on they are the
 * author's own, so this is never done to a story that is opened again. A tag that has one of the
 * names already stays as it is.
 */
export function withUtilityTags(story: Story): Story {
  return STAMPS.reduce((now, stamp) => {
    const { name, sign } = STAMP_LOOKS[stamp];
    const edit = addTag(now, name, "utility");
    if (!edit.ok || edit.story === now) return now;
    const tag = { ...edit.thing, stamp, icon: sign, description: toRichText(PURPOSES[stamp]) };
    return { ...now, tags: [...now.tags, tag] };
  }, story);
}
