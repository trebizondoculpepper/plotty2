import { useEffect, useRef, useState } from "react";
import { Said } from "../../ui/Said.tsx";
import { useSaid } from "../../ui/useSaid.ts";
import { WholeStory } from "../../ui/WholeStory.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";
import { TagList } from "./TagList.tsx";

/** Every tag of the story. What one of them has is in its Inspector. */
export function TagLibrary({ story, change, chosenChapters, onOpenTag, onSelect }: ViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [said, setSaid] = useSaid();
  const focusOn = useRef<string | null>(null);
  const area = useRef<HTMLDivElement>(null);

  function pick(id: string) {
    setPicked(id);
    onSelect("tag", id);
  }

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
      <div className={styles.library}>
        <TagList
          story={story}
          change={change}
          picked={picked}
          onPick={pick}
          onOpenTag={onOpenTag}
          onAdded={(tag, isNew) => {
            pick(tag.id);
            focusOn.current = tag.id;
            setSaid(isNew ? `${tag.name} added.` : `There is already a tag “${tag.name}”.`);
          }}
          onStopped={() => {
            focusOn.current = "new";
          }}
          onSay={setSaid}
        />
      </div>
      <Said>{said}</Said>
    </div>
  );
}
