import { useId, useState } from "react";
import { cleanName } from "../../model/names.ts";
import type { Story, Tag } from "../../model/story.ts";
import { addTag } from "../../model/tags.ts";
import { attempt } from "../../state/attempt.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";
import { count } from "./words.ts";

interface TagListProps extends Pick<ViewProps, "story" | "change"> {
  readonly chosen: string | null;
  readonly onChoose: (id: string) => void;
  readonly onAdded: (id: string) => void;
}

/** The tags by type, with a field that finds them and one that adds them. */
export function TagList({ story, change, chosen, onChoose, onAdded }: TagListProps) {
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const found = story.tags.filter((tag) => fits(tag, search));

  function add(name: string) {
    const edit = attempt(story, change, (now) => addTag(now, name));
    if (!edit.ok) return;
    setAdding(false);
    // Otherwise the new tag might not show.
    setSearch("");
    onAdded(edit.thing.id);
  }

  return (
    <>
      <input
        type="search"
        className={styles.search}
        aria-label="Search tags"
        placeholder="Search tags…"
        value={search}
        onChange={({ target }) => setSearch(target.value)}
      />
      {adding ? (
        <input
          type="text"
          className={styles.search}
          aria-label="Name of the new tag"
          placeholder="Tag name, then Enter"
          autoComplete="off"
          // The author has just asked for this field.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          onBlur={() => setAdding(false)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              add(event.currentTarget.value);
            }
            if (event.key === "Escape") {
              event.preventDefault();
              setAdding(false);
              onAdded("new");
            }
          }}
        />
      ) : (
        <button type="button" data-tag="new" onClick={() => setAdding(true)}>
          + New tag
        </button>
      )}
      {story.tags.length === 0 && <p>No tags yet. Add one with + New tag.</p>}
      {story.tags.length > 0 && found.length === 0 && <p>No tag matches.</p>}
      <div className={styles.groups}>
        {story.tagTypes.map((type) => {
          const tags = found.filter((tag) => tag.type === type.id);
          return (
            tags.length > 0 && (
              <TagGroup
                key={type.id}
                name={type.name}
                tags={tags}
                story={story}
                chosen={chosen}
                onChoose={onChoose}
              />
            )
          );
        })}
      </div>
    </>
  );
}

interface TagGroupProps extends Pick<TagListProps, "story" | "chosen" | "onChoose"> {
  readonly name: string;
  readonly tags: readonly Tag[];
}

function TagGroup({ name, tags, story, chosen, onChoose }: TagGroupProps) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h3 id={id}>{name}</h3>
      <ul>
        {tags.map((tag) => (
          <li key={tag.id}>
            <button
              type="button"
              className={styles.tag}
              data-tag={tag.id}
              aria-current={tag.id === chosen}
              onClick={() => onChoose(tag.id)}
            >
              <span className={styles.swatch} style={{ background: tag.color }} />
              <span className={styles.name}>
                {tag.icon} {tag.name}
              </span>
              <span className={styles.quiet}>{count(scenesOf(story, tag), "scene")}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function scenesOf({ scenes }: Story, tag: Tag): number {
  return scenes.filter(({ tags }) => tags.some((link) => link.tag === tag.id)).length;
}

function fits({ name, otherNames }: Tag, search: string): boolean {
  const words = cleanName(search).toLowerCase();
  return [name, ...otherNames].some((each) => each.toLowerCase().includes(words));
}
