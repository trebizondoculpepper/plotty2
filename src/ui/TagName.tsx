import type { Tag } from "../model/story.ts";
import { tagIcon } from "../model/tags.ts";

interface TagNameProps {
  readonly tag: Pick<Tag, "type" | "icon" | "name">;
}

/** The icon of a tag and its name. A screen reader says only the name. */
export function TagName({ tag }: TagNameProps) {
  const icon = tagIcon(tag);
  return (
    <>
      {icon !== "" && <span aria-hidden="true">{icon} </span>}
      {tag.name}
    </>
  );
}
