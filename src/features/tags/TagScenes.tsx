import { useRef } from "react";
import type { Tag } from "../../model/story.ts";
import { unlinkTag } from "../../model/tagLinks.ts";
import { scenesWithTag } from "../../model/tagScenes.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { LinkFields } from "../../ui/LinkFields.tsx";
import { focusBeside } from "../../ui/focusBeside.ts";
import { distinctTitles, scenePlaces } from "../../ui/sceneMoves.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";

interface TagScenesProps extends Pick<ViewProps, "story" | "change" | "onFollow"> {
  readonly tag: Tag;
  readonly onSay: (words: string) => void;
}

/** The scenes that have the tag, with what it does in each. */
export function TagScenes({ story, change, tag, onFollow, onSay }: TagScenesProps) {
  const scenes = scenesWithTag(story, tag.id);
  const names = distinctTitles(
    scenes.map(({ scene }) => scene),
    scenePlaces(story),
  );
  const list = useRef<HTMLUListElement>(null);
  const reading = useRef<HTMLButtonElement>(null);
  return (
    <section aria-label="Scenes with this tag">
      <h4>Scenes — {scenes.length} tagged</h4>
      {scenes.length === 0 && <p>No scene has this tag yet.</p>}
      <button ref={reading} type="button" onClick={() => onFollow(tag.id)}>
        Read only its scenes
      </button>
      <ul ref={list}>
        {scenes.map(({ scene, link, place }, at) => {
          const title = sceneTitle(scene);
          const where = place
            ? `${chapterTitle(place.chapter, story)}, scene ${place.number}`
            : "Unplaced";
          const name = names.get(scene.id) ?? title;
          return (
            <li key={scene.id} className={styles.scene} aria-label={name}>
              <p>
                {title}
                <br />
                <span className={styles.quiet}>{where}</span>
              </p>
              <LinkFields
                story={story}
                change={change}
                sceneId={scene.id}
                link={link}
                where={name}
              />
              <button
                type="button"
                aria-label={`Untag ${name}`}
                onClick={() => {
                  if (!focusBeside(list.current, at)) reading.current?.focus();
                  attempt(story, change, (now) => unlinkTag(now, scene.id, tag.id));
                  onSay(`${tag.name} taken off ${name}.`);
                }}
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
