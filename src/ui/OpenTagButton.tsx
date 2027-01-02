import type { Tag } from "../model/story.ts";
import { Tip } from "./Tip.tsx";
import { TouchWord } from "./TouchWord.tsx";

interface OpenTagButtonProps {
  readonly tag: Tag;
  readonly onOpenTag: (id: string) => void;
}

/** Stands beside a tag that is picked out in a list, and does what a double click on it does. */
export function OpenTagButton({ tag, onOpenTag }: OpenTagButtonProps) {
  return (
    <Tip>
      <button
        type="button"
        aria-label={`Open the tag ${tag.name}`}
        onClick={() => onOpenTag(tag.id)}
      >
        ✎<TouchWord>Open</TouchWord>
      </button>
    </Tip>
  );
}
