import type { Tag } from "../../model/story.ts";
import { editTagLink, INTENSITY, unlinkTag } from "../../model/tagLinks.ts";
import { scenesWithTag } from "../../model/tagScenes.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { DraftField } from "../../ui/DraftField.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";

interface TagScenesProps extends Pick<ViewProps, "story" | "change"> {
  readonly tag: Tag;
}

/** The scenes that have the tag, with what it does in each. */
export function TagScenes({ story, change, tag }: TagScenesProps) {
  const scenes = scenesWithTag(story, tag.id);
  const roles = new Set(
    story.scenes.flatMap(({ tags }) => tags.map(({ role }) => role)).filter((role) => role !== ""),
  );
  return (
    <section aria-label="Scenes with this tag">
      <h4>Scenes — {scenes.length} tagged</h4>
      {scenes.length === 0 && <p>No scene has this tag yet.</p>}
      <ul>
        {scenes.map(({ scene, link, place }) => {
          const title = sceneTitle(scene);
          return (
            <li key={scene.id} className={styles.scene} aria-label={title}>
              <p>
                {title}
                <br />
                <span className={styles.quiet}>
                  {place ? `${chapterTitle(place.chapter)}, scene ${place.number}` : "Unplaced"}
                </span>
              </p>
              <DraftField
                label="Intensity"
                inputMode="decimal"
                value={String(link.intensity)}
                onSave={(text) => {
                  // Empty is null, which gives the initial intensity.
                  const typed = text.trim().replace("−", "-").replace(",", ".");
                  const intensity = typed === "" ? null : Number(typed);
                  const edit = attempt(story, change, (now) =>
                    editTagLink(now, scene.id, tag.id, { intensity }),
                  );
                  const { min, max, step } = INTENSITY;
                  return edit.ok ? null : `From ${min} to ${max}, in steps of ${step}.`;
                }}
              />
              <DraftField
                label="Role in this scene"
                value={link.role}
                suggestions={[...roles]}
                onSave={(role) => {
                  attempt(story, change, (now) => editTagLink(now, scene.id, tag.id, { role }));
                  return null;
                }}
              />
              <button
                type="button"
                aria-label={`Untag ${title}`}
                onClick={() => attempt(story, change, (now) => unlinkTag(now, scene.id, tag.id))}
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
