import type { TagLink } from "../model/story.ts";
import { editTagLink } from "../model/tagLinks.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";
import { DraftField } from "./DraftField.tsx";
import { INTENSITY_HINT, typedIntensity } from "./typedIntensity.ts";

interface LinkFieldsProps extends Pick<ViewProps, "story" | "change"> {
  readonly sceneId: string;
  readonly link: TagLink;
  /** What tells the fields from others on the page, such as "in Snow". It isn't shown. */
  readonly where?: string;
}

/** What a tag does in one scene: how strongly it is there, and its role. */
export function LinkFields({ story, change, sceneId, link, where }: LinkFieldsProps) {
  const roles = new Set(
    story.scenes.flatMap(({ tags }) => tags.map(({ role }) => role)).filter((role) => role !== ""),
  );
  return (
    <>
      <DraftField
        label="Intensity"
        where={where}
        inputMode="decimal"
        value={String(link.intensity)}
        onSave={(text) => {
          // Empty is null, which gives the initial intensity.
          const intensity = typedIntensity(text);
          const edit = attempt(story, change, (now) =>
            editTagLink(now, sceneId, link.tag, { intensity }),
          );
          return edit.ok ? null : INTENSITY_HINT;
        }}
      />
      <DraftField
        label="Role in this scene"
        where={where}
        value={link.role}
        suggestions={[...roles]}
        onSave={(role) => {
          attempt(story, change, (now) => editTagLink(now, sceneId, link.tag, { role }));
          return null;
        }}
      />
    </>
  );
}
