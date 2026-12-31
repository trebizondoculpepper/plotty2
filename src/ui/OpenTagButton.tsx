import type { Tag } from "../model/story.ts";

interface OpenTagButtonProps {
  readonly tag: Tag;
  readonly onOpenTag: (id: string) => void;
}

/** Stands beside a tag that is picked out in a list, and does what a double click on it does. */
export function OpenTagButton({ tag, onOpenTag }: OpenTagButtonProps) {
  return (
    <button
      type="button"
      aria-label={`Open the tag ${tag.name}`}
      title="Open this tag"
      onClick={() => onOpenTag(tag.id)}
    >
      ✎
    </button>
  );
}
