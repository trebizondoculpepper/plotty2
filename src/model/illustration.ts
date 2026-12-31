import { picturesOf } from "./pictures.ts";
import { toPlainText } from "./richText.ts";
import type { Picture, Story, Tag } from "./story.ts";
import { tagType, type TagTypeId } from "./tagTypes.ts";
import { ideaWords } from "./titles.ts";

/** A service that makes pictures. */
export interface Illustrator {
  readonly id: string;
  readonly name: string;
  /** What one picture costs, in words. Null when that isn't known. */
  readonly charge: string | null;
  /** Makes a result to try the rest with, on this device, until a service makes real ones. */
  readonly sample: () => Promise<Blob>;
}

export interface IllustrationRequest {
  /** What it is of, such as "Mara". */
  readonly name: string;
  readonly prompt: string;
  /** Whether the author has described it, and the prompt says more than its name. */
  readonly isDescribed: boolean;
  /** Who and what is in a scene, for the author to choose from. */
  readonly seen: readonly Seen[];
}

/** A character, place or thing in a scene, of which the author chooses what is sent. */
export interface Seen {
  /** The id of its tag. */
  readonly id: string;
  readonly name: string;
  /** What would be said about it. */
  readonly words: string;
  readonly isDescribed: boolean;
  /** Pictures of it that could go along. */
  readonly pictures: readonly Picture[];
}

/** What the author has chosen of that. What isn't in it stays here. */
export interface Included {
  readonly id: string;
  readonly words: string;
  /** The ids of its pictures. */
  readonly pictures: readonly string[];
}

/** What can be seen in a scene, and so says how its picture looks. */
const SEEN: readonly TagTypeId[] = ["character", "location", "thing", "macguffin"];

/**
 * What to ask for a picture of a scene, a tag or an idea, in the author's own words. It takes the
 * description and never the notes or the main text. Who and what is in a scene stands beside the
 * prompt, so that nothing of it goes along unless the author wants that. Null if the story has no such thing.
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
      .filter((each) => SEEN.includes(each.type))
      .map((each) => ({
        id: each.id,
        name: each.name,
        words: `In it is ${called(each)}. ${describe(each)}`.trim(),
        isDescribed: describe(each) !== "",
        pictures: picturesOf(story, each.id),
      }));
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
    toPlainText(idea.text).trim(),
  );
}

function request(
  name: string,
  begin: readonly string[],
  description: string,
  seen: readonly Seen[] = [],
): IllustrationRequest {
  const prompt = joined([...begin, description]);
  return { name, prompt, isDescribed: description !== "", seen };
}

/** Those that are included until the author chooses, which are the ones with a description. */
export function includedAtFirst(seen: readonly Seen[]): readonly Included[] {
  return seen
    .filter(({ isDescribed }) => isDescribed)
    .map(({ id, words }) => ({ id, words, pictures: [] }));
}

/** All that would be sent: the prompt with what was chosen, and the pictures that were. */
export function toSend(
  prompt: string,
  { seen }: Pick<IllustrationRequest, "seen">,
  included: readonly Included[],
): { readonly text: string; readonly pictures: readonly Picture[] } {
  const chosen = seen.flatMap(({ id, pictures }) => {
    const own = included.find((each) => each.id === id);
    return own ? [{ words: own.words, pictures, ids: own.pictures }] : [];
  });
  return {
    text: joined([prompt, ...chosen.map(({ words }) => words)]),
    pictures: chosen.flatMap(({ pictures, ids }) => pictures.filter(({ id }) => ids.includes(id))),
  };
}

const joined = (parts: readonly string[]) =>
  parts.filter((part) => part.trim() !== "").join("\n\n");

const describe = ({ description }: Tag) => toPlainText(description).trim();

/** Such as: a character called “Mara”. */
function called({ name, type }: Tag): string {
  if (type === "unknown" || type === "utility") return `“${name}”`;
  const kind = tagType(type).name.toLowerCase();
  return `${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind} called “${name}”`;
}
