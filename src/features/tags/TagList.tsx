import { useId, useState } from "react";
import type { Color, Story, Tag } from "../../model/story.ts";
import { addTag, isFoundBy, labelOf } from "../../model/tags.ts";
import { attempt } from "../../state/attempt.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";
import { ColorFilter } from "../../ui/ColorFilter.tsx";
import { Said } from "../../ui/Said.tsx";
import { count } from "../../ui/words.ts";

interface TagListProps extends Pick<ViewProps, "story" | "change"> {
  readonly chosen: string | null;
  readonly onChoose: (tag: Tag) => void;
  /** Also for a name that a tag has already. That one isn't new. */
  readonly onAdded: (tag: Tag, isNew: boolean) => void;
  /** Escape ended the new name. */
  readonly onStopped: () => void;
  readonly onSay: (words: string) => void;
}

/** The tags by type, with a field that finds them and one that adds them. */
export function TagList(props: TagListProps) {
  const { story, change, chosen, onChoose, onAdded, onStopped, onSay } = props;
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [color, setColor] = useState<Color | null>(null);
  const found = story.tags.filter(
    (tag) => isFoundBy(tag, search) && (color === null || labelOf(tag) === color),
  );

  function add(name: string) {
    const edit = attempt(story, change, (now) => addTag(now, name));
    if (!edit.ok) {
      onSay("A tag needs a name.");
      return;
    }
    setAdding(false);
    // Otherwise the new tag might not show.
    setSearch("");
    setColor(null);
    onAdded(edit.thing, edit.story !== story);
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
      <Said>
        {search === ""
          ? ""
          : `${found.length} of ${count(story.tags.length, "tag")} ${found.length === 1 ? "matches" : "match"}.`}
      </Said>
      <ColorFilter
        things="tags"
        colors={story.tags.map(labelOf)}
        chosen={color}
        onChoose={setColor}
        others="left out"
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
              onStopped();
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
              onClick={() => onChoose(tag)}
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
