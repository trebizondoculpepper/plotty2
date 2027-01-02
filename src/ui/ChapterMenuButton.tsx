import type { ViewProps } from "../view.ts";
import { Tip } from "./Tip.tsx";
import { TouchWord } from "./TouchWord.tsx";

interface ChapterMenuButtonProps extends Pick<ViewProps, "onChapterMenu"> {
  readonly id: string;
  /** The title of the chapter, as it shows. */
  readonly title: string;
}

/** Opens the menu of a chapter, for those who don't know of a right-click or a long press. */
export function ChapterMenuButton({ id, title, onChapterMenu }: ChapterMenuButtonProps) {
  return (
    <Tip>
      <button
        type="button"
        data-chapter-menu={id}
        aria-label={`Menu of ${title}`}
        aria-haspopup="menu"
        onClick={({ currentTarget }) => {
          const { left, bottom } = currentTarget.getBoundingClientRect();
          onChapterMenu(id, left, bottom);
        }}
      >
        <span aria-hidden="true">⋯</span>
        <TouchWord>Menu</TouchWord>
      </button>
    </Tip>
  );
}
