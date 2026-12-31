import { useEffect, useRef, useState } from "react";
import type { Story, Tag } from "../../model/story.ts";
import { mergeTags } from "../../model/tagMerge.ts";
import { deleteTag } from "../../model/tags.ts";
import { tagType } from "../../model/tagTypes.ts";
import { scenesWithTag } from "../../model/tagScenes.ts";
import { attempt } from "../../state/attempt.ts";
import { count } from "../../ui/words.ts";
import { Said } from "../../ui/Said.tsx";
import { WholeStory } from "../../ui/WholeStory.tsx";
import type { ViewProps } from "../../view.ts";
import { TagDetails } from "./TagDetails.tsx";
import styles from "./TagLibrary.module.css";
import { TagList } from "./TagList.tsx";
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
    const find = (tag: string) =>
      area.current?.querySelector<HTMLElement>(`[data-tag="${CSS.escape(tag)}"]`);
    // A search can leave it out.
    (find(focusOn.current) ?? find("new"))?.focus();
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
            onMerge={(ids) => {
              const edit = attempt(story, change, (now) => mergeTags(now, ids));
              if (!edit.ok) return;
              const { thing } = edit;
              setChosenId(thing.id);
              focusOn.current = thing.id;
              const scenes = count(scenesWithTag(edit.story, thing.id).length, "scene");
              setSaid(`${ids.length} tags are now ${thing.name}, in ${scenes}.`);
            }}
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
  return `${tag.name} is open: ${tagType(tag.type).name}, ${count(scenesWithTag(story, tag.id).length, "scene")}.`;
}
