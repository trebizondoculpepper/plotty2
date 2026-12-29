import { useEffect, useRef, useState } from "react";
import type { Story, Tag } from "../../model/story.ts";
import { deleteTag } from "../../model/tags.ts";
import { scenesWithTag } from "../../model/tagScenes.ts";
import { count } from "../../ui/words.ts";
import { Said } from "../../ui/Said.tsx";
import { WholeStory } from "../../ui/WholeStory.tsx";
import type { ViewProps } from "../../view.ts";
import { TagDetails } from "./TagDetails.tsx";
import styles from "./TagLibrary.module.css";
import { TagList } from "./TagList.tsx";
import { TagTypes } from "./TagTypes.tsx";
import { useSaid } from "../../ui/useSaid.ts";

/** Every tag of the story, and everything about the one that is chosen. */
export function TagLibrary(props: ViewProps) {
  const { story, change, chosenChapters, wantedTag, onIdea, onFollow } = props;
  const [chosenId, setChosenId] = useState(wantedTag);
  const [said, setSaid] = useSaid();
  const focusOn = useRef<string | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const chosen = story.tags.find(({ id }) => id === chosenId);

  // The button of a new tag is there only after the story has changed.
  useEffect(() => {
    if (focusOn.current === null) return;
    area.current
      ?.querySelector<HTMLElement>(`[data-tag="${CSS.escape(focusOn.current)}"]`)
      ?.focus();
    focusOn.current = null;
  });

  return (
    <div ref={area}>
      <h2>Tag library</h2>
      <WholeStory story={story} chosenChapters={chosenChapters} />
      <div className={styles.columns}>
        <div className={styles.side}>
          <TagList
            story={story}
            change={change}
            chosen={chosen?.id ?? null}
            onChoose={(tag) => {
              setChosenId(tag.id);
              setSaid(openWords(story, tag));
            }}
            onAdded={(tag, isNew) => {
              setChosenId(tag.id);
              focusOn.current = tag.id;
              setSaid(
                isNew ? `${tag.name} added.` : `There is already a tag “${tag.name}”. It is open.`,
              );
            }}
            onStopped={() => {
              focusOn.current = "new";
            }}
            onSay={setSaid}
          />
          <TagTypes story={story} change={change} onSay={setSaid} />
        </div>
        {chosen ? (
          <TagDetails
            key={chosen.id}
            story={story}
            change={change}
            tag={chosen}
            onIdea={onIdea}
            onFollow={onFollow}
            onSay={setSaid}
            onDelete={() => {
              const at = story.tags.indexOf(chosen);
              const next = story.tags[at + 1] ?? story.tags[at - 1];
              change((now) => {
                const edit = deleteTag(now, chosen.id);
                return edit.ok ? edit.story : now;
              });
              setChosenId(next?.id ?? null);
              focusOn.current = next?.id ?? "new";
              setSaid(
                [`${chosen.name} deleted.`, next && openWords(story, next)]
                  .filter(Boolean)
                  .join(" "),
              );
            }}
          />
        ) : (
          story.tags.length > 0 && <p>Choose a tag to see and change what it has.</p>
        )}
      </div>
      <Said>{said}</Said>
    </div>
  );
}

/** "Mara is open: Character, 4 scenes." */
function openWords(story: Story, tag: Tag): string {
  const type = story.tagTypes.find(({ id }) => id === tag.type)?.name ?? "Unknown";
  return `${tag.name} is open: ${type}, ${count(scenesWithTag(story, tag.id).length, "scene")}.`;
}
