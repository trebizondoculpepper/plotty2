import type { Tag } from "../../model/story.ts";
import { unlinkTag } from "../../model/tagLinks.ts";
import { scenesWithTag } from "../../model/tagScenes.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { LinkFields } from "../../ui/LinkFields.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";

interface TagScenesProps extends Pick<ViewProps, "story" | "change" | "onFollow"> {
  readonly tag: Tag;
}

/** The scenes that have the tag, with what it does in each. */
export function TagScenes({ story, change, tag, onFollow }: TagScenesProps) {
  const scenes = scenesWithTag(story, tag.id);
  return (
    <section aria-label="Scenes with this tag">
      <h4>Scenes — {scenes.length} tagged</h4>
      {scenes.length === 0 && <p>No scene has this tag yet.</p>}
      <button type="button" onClick={() => onFollow(tag.id)}>
        Read only its scenes
      </button>
      <ul>
        {scenes.map(({ scene, link, place }) => {
          const title = sceneTitle(scene);
          return (
            <li key={scene.id} className={styles.scene} aria-label={title}>
              <p>
                {title}
                <br />
                <span className={styles.quiet}>
                  {place
                    ? `${chapterTitle(place.chapter, story)}, scene ${place.number}`
                    : "Unplaced"}
                </span>
              </p>
              <LinkFields story={story} change={change} sceneId={scene.id} link={link} />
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
