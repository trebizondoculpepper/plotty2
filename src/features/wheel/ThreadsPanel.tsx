import { tagColor } from "../../model/tags.ts";
import { TagName } from "../../ui/TagName.tsx";
import type { Thread } from "../../model/threads.ts";
import { sceneTitle } from "../../model/titles.ts";
import { listed } from "../../ui/words.ts";
import styles from "./Wheel.module.css";

interface ThreadsPanelProps {
  readonly threads: readonly Thread[];
  readonly picked: readonly string[];
  readonly onToggle: (tag: string) => void;
  readonly onOpenTag: (tag: string) => void;
}

/** The chosen tags beside the wheel, with the scenes of each. */
export function ThreadsPanel({ threads, picked, onToggle, onOpenTag }: ThreadsPanelProps) {
  const linked = threads.filter(({ scenes }) => scenes.length > 0);
  if (linked.length === 0) return null;
  return (
    <section aria-label="Threads on the wheel" className={styles.panel}>
      <h2>Threads</h2>
      <ul>
        {linked.map(({ tag, scenes }) => (
          <li key={tag.id} data-faded={picked.length > 0 && !picked.includes(tag.id)}>
            <button
              type="button"
              aria-pressed={picked.includes(tag.id)}
              onClick={() => onToggle(tag.id)}
            >
              <strong>
                <span className={styles.swatch} style={{ background: tagColor(tag) }} />
                <TagName tag={tag} />
              </strong>
              <span>Linked scenes: {listed(scenes.map(({ scene }) => sceneTitle(scene)))}</span>
            </button>
            <button
              type="button"
              aria-label={`Open the tag ${tag.name}`}
              onClick={() => onOpenTag(tag.id)}
            >
              ✎
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
