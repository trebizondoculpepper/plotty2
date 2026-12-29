import { STAMP_LOOKS } from "../model/stamps.ts";
import type { Story } from "../model/story.ts";
import type { TagFilter } from "../model/tagFilter.ts";
import styles from "./FilterNews.module.css";

interface FilterNewsProps {
  readonly story: Story;
  readonly filter: TagFilter;
  readonly onClear: () => void;
}

/** Says why scenes are faded, in a view that has no filters of its own. */
export function FilterNews({ story: { scenes }, filter, onClear }: FilterNewsProps) {
  const { tag, stamp } = filter;
  if (!tag && !stamp) return null;
  const what = [
    tag && `tagged ${tag.name}`,
    stamp && `with the stamp “${STAMP_LOOKS[stamp].name}”`,
  ].filter(Boolean);
  const having = scenes.length - filter.faded.size;
  return (
    <div className={styles.news}>
      <output>
        {tag ? "Tag filter" : "Stamps"}: scenes {what.join(" and ")} ({having} of {scenes.length});
        others dimmed
      </output>
      <button type="button" onClick={onClear}>
        Clear filter
      </button>
    </div>
  );
}
