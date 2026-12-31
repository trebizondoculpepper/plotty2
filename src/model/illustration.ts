import { toPlainText } from "./richText.ts";
import type { Story, Tag } from "./story.ts";
import { tagType, type TagTypeId } from "./tagTypes.ts";
import { ideaWords } from "./titles.ts";

/** A service that makes pictures. */
export interface Illustrator {
  readonly id: string;
  readonly name: string;
  /** What one picture costs, in words. Null when that isn't known. */
  readonly charge: string | null;
}

export interface IllustrationRequest {
  /** What it is of, such as "Mara". */
  readonly name: string;
  readonly prompt: string;
  /** Whether the author has described it, and the prompt says more than its name. */
  readonly isDescribed: boolean;
}

/** What can be seen in a scene, and so says how its picture looks. */
const SEEN: readonly TagTypeId[] = ["character", "location", "thing", "macguffin"];

/**
 * What to ask for a picture of a scene, a tag or an idea, in the author's own words. It takes the
 * description and never the notes or the main text. Null if the story has no such thing.
 */
export function illustrationRequest(story: Story, id: string): IllustrationRequest | null {
  const isIt = (thing: { readonly id: string }) => thing.id === id;
  const tag = story.tags.find(isIt);
  if (tag) return request(tag.name, [`An illustration of ${called(tag)}.`], describe(tag));

  const scene = story.scenes.find(isIt);
  if (scene) {
    const title = scene.title.trim();
    const what = title === "" ? "a scene" : `a scene called “${title}”`;
    const seen = scene.tags
      .flatMap((link) => story.tags.find((each) => each.id === link.tag) ?? [])
      .filter((each) => SEEN.includes(each.type) && describe(each) !== "")
      .map((each) => `In it is ${called(each)}. ${describe(each)}`);
    return request(
      title || "Untitled scene",
      [`An illustration of ${what}.`],
      toPlainText(scene.precis).trim(),
      seen,
    );
  }

  const idea = story.ideas.find(isIt);
  if (!idea) return null;
  // A note without words of its own is known by its passage, which is main text and stays here.
  return request(
    ideaWords(idea).trim().split("\n", 1)[0] || "Untitled idea",
    ["An illustration of this idea:"],
    idea.text.trim(),
  );
}

function request(
  name: string,
  begin: readonly string[],
  description: string,
  more: readonly string[] = [],
): IllustrationRequest {
  const parts = [...begin, description, ...more].filter((part) => part !== "");
  return { name, prompt: parts.join("\n\n"), isDescribed: parts.length > begin.length };
}

const describe = ({ description }: Tag) => toPlainText(description).trim();

/** Such as: a character called “Mara”. */
function called({ name, type }: Tag): string {
  if (type === "unknown") return `“${name}”`;
  const kind = tagType(type).name.toLowerCase();
  return `${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind} called “${name}”`;
}
