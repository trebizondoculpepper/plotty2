import type { RefObject } from "react";
import type { Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import type { Selection } from "../state/selection.ts";
import { NOTHING } from "../state/selection.ts";
import { Filters } from "../ui/Filters.tsx";
import { listed } from "../ui/words.ts";
import { ChapterList } from "./ChapterList.tsx";
import { ALL, chosenTitles } from "./chapterStops.ts";

interface ChapterFiltersProps {
  readonly story: Story;
  /** The chapters that the views show. With none, they show all. */
  readonly choice: Selection;
  readonly onChoose: (choice: Selection) => void;
  /** Where the focus is in the open list: a chapter, or all of them. Null while it is closed. */
  readonly openAt: string | null;
  readonly onOpenAt: (at: string | null) => void;
  /** The button that opens the list. */
  readonly chooser: RefObject<HTMLButtonElement | null>;
}

/** The choice of chapters as a filter, for a view that has no room for the bar. It is the same choice. */
export function ChapterFilters(props: ChapterFiltersProps) {
  const { story, choice, onChoose, openAt, onOpenAt, chooser } = props;
  const titles = chosenTitles(story, choice.chosen);
  return (
    <Filters
      thing="scene"
      opening={{
        isOpen: openAt !== null,
        onOpen: (isOpen) => onOpenAt(isOpen ? (choice.chosen.at(0) ?? ALL) : null),
        button: chooser,
      }}
      filters={[
        {
          name: divisionOf(story).Many,
          on:
            titles.length > 1
              ? `${titles.length} of ${story.chapters.length}`
              : (titles.at(0) ?? null),
          details: titles.length > 1 ? listed(titles) : undefined,
          list: (
            <ChapterList
              story={story}
              choice={choice}
              onChoose={onChoose}
              filterColor={null}
              at={openAt ?? ALL}
              onAt={onOpenAt}
            />
          ),
          onClear: () => onChoose(NOTHING),
        },
      ]}
    />
  );
}
