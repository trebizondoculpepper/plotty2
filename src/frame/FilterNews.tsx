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
  if (!filter.tag) return null;
  const having = scenes.length - filter.faded.size;
  return (
    <div className={styles.news}>
      <output>
        Tag filter: scenes tagged {filter.tag.name} ({having} of {scenes.length}); others dimmed
      </output>
      <button type="button" onClick={onClear}>
        Clear filter
      </button>
    </div>
  );
}
