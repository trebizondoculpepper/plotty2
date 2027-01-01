import { allChapters } from "../model/placement.ts";
import { recolor, sharedColor, type Colored } from "../model/recolor.ts";
import type { Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterTitle, ideaWords, sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { LABELS } from "../theme/palettes.ts";
import type { ViewProps } from "../view.ts";
import { ColorPicker, type PickerButton } from "./ColorPicker.tsx";
import { count } from "./words.ts";

export interface PartColorProps extends Pick<ViewProps, "story" | "change">, PickerButton {
  readonly part: Colored;
  /** Only these get the colour, whatever is selected. */
  readonly ids: readonly string[];
}

/** A button for the colour of scenes, chapters or ideas. */
export function PartColor({ story, change, part, ids, ...button }: PartColorProps) {
  const things = () => colored(story, part).filter(({ id }) => ids.includes(id));
  return (
    <ColorPicker
      {...button}
      name={() => {
        const [first, ...others] = things();
        const words =
          others.length === 0 ? first?.name : count(others.length + 1, kindOf(story, part));
        return `Colour of ${words}`;
      }}
      palette={() => ({
        none: part === "chapters" ? "No colour" : "Automatic colour",
        table: LABELS,
        label: "Colour labels",
        color: sharedColor(things()),
      })}
      onPick={(color) => attempt(story, change, (now) => recolor(now, part, ids, color))}
    />
  );
}

function kindOf(story: Story, part: Colored): string {
  if (part === "chapters") return divisionOf(story).one;
  return part === "scenes" ? "scene" : "idea";
}

function colored(story: Story, part: Colored) {
  if (part === "scenes") {
    return story.scenes.map(({ id, color, ...scene }) => ({ id, color, name: sceneTitle(scene) }));
  }
  if (part === "chapters") {
    return allChapters(story).map((chapter) => ({
      id: chapter.id,
      color: chapter.color,
      name: chapterTitle(chapter, story),
    }));
  }
  return story.ideas.map((idea) => ({ id: idea.id, color: idea.color, name: ideaWords(idea) }));
}
