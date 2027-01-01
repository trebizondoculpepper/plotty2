import { placedIn } from "./placement.ts";
import { countWords, toPlainText } from "./richText.ts";
import type { Scene, Story } from "./story.ts";

/** How long the main text of some scenes is. */
export interface Figures {
  readonly scenes: number;
  readonly words: number;
  /** With spaces, and without the ends of paragraphs. A letter and its accent are one. */
  readonly characters: number;
}

/** How many words are read in a minute, as an estimate. */
export const WORDS_A_MINUTE = 200;

export function figuresOf(scenes: readonly Pick<Scene, "text">[]): Figures {
  let words = 0;
  let characters = 0;
  for (const { text } of scenes) {
    words += countWords(text);
    characters += toPlainText(text).match(/[^\n\p{M}]/gu)?.length ?? 0;
  }
  return { scenes: scenes.length, words, characters };
}

/** The figures of the book, and how many scenes are outside it and not in them. */
export function figuresOfStory(story: Story): Figures & { readonly unplaced: number } {
  const placed = story.scenes.filter(placedIn(story));
  return { ...figuresOf(placed), unplaced: story.scenes.length - placed.length };
}
