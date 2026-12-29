import type { Tag } from "../model/story.ts";
import { editTag } from "../model/tags.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";
import { DraftField } from "./DraftField.tsx";

interface TagNameFieldProps extends Pick<ViewProps, "story" | "change"> {
  readonly tag: Tag;
}

/** Renames a tag everywhere, unless another one has the name. */
export function TagNameField({ story, change, tag }: TagNameFieldProps) {
  return (
    <DraftField
      label="Name"
      value={tag.name}
      onSave={(name) => {
        const edit = attempt(story, change, (now) => editTag(now, tag.id, { name }));
        if (edit.ok) return null;
        return edit.problem === "taken"
          ? `Another tag is already called “${name.trim()}”.`
          : "A tag needs a name.";
      }}
    />
  );
}
