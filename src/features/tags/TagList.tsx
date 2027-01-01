import { OpenTagButton } from "../../ui/OpenTagButton.tsx";
import { TagName } from "../../ui/TagName.tsx";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Color, Story, Tag } from "../../model/story.ts";
import { addTag, isFoundBy, tagColor } from "../../model/tags.ts";
import { TAG_TYPES, type TagTypeId } from "../../model/tagTypes.ts";
import { count as countUse } from "../../reports/reports.ts";
import { attempt } from "../../state/attempt.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";
import { LABELS } from "../../theme/palettes.ts";
import { Filters } from "../../ui/Filters.tsx";
import { Said } from "../../ui/Said.tsx";
import { count, matchWords } from "../../ui/words.ts";

interface TagListProps extends Pick<ViewProps, "story" | "change" | "onOpenTag"> {
  readonly picked: string | null;
  readonly onPick: (id: string) => void;
  /** Also for a name that a tag has already. That one isn't new. */
  readonly onAdded: (tag: Tag, isNew: boolean) => void;
  readonly onSay: (words: string) => void;
}

/** The tags by type, with a field that finds them and one that adds them. */
export function TagList(props: TagListProps) {
  const { story, change, picked, onPick, onOpenTag, onAdded, onSay } = props;
  const searchField = useRef<HTMLInputElement>(null);
  const newTag = useRef<HTMLButtonElement>(null);
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [color, setColor] = useState<Color | null>(null);
  const [type, setType] = useState<TagTypeId | null>(null);
  const ofAnyType = story.tags.filter(
    (tag) => isFoundBy(tag, search) && (color === null || tagColor(tag) === color),
  );
  const found = type === null ? ofAnyType : ofAnyType.filter((tag) => tag.type === type);
  // A tag whose type the author changes would otherwise go from under the focus.
  const kept = ofAnyType.find((tag) => tag.id === picked && !found.includes(tag));

  const having = (value: string, of: (tag: Tag) => string) =>
    story.tags.filter((tag) => of(tag) === value).length;

  /** When nothing narrows them down any more, no number of matches says so. */
  function sayAll(...filters: readonly (string | null)[]) {
    if (search === "" && filters.every((each) => each === null)) {
      onSay(`All ${story.tags.length} tags show.`);
    }
  }

  function showAll() {
    setSearch("");
    setColor(null);
    setType(null);
  }

  function add(name: string) {
    const edit = attempt(story, change, (now) => addTag(now, name));
    if (!edit.ok) {
      onSay("A tag needs a name.");
      return;
    }
    setAdding(false);
    // Otherwise the new tag might not show.
    showAll();
    onAdded(edit.thing, edit.story !== story);
  }

  return (
    <>
      <div className={styles.toolbar}>
        <input
          ref={searchField}
          type="search"
          className={styles.search}
          aria-label="Search tags"
          placeholder="Search tags…"
          value={search}
          onChange={({ target }) => setSearch(target.value)}
        />
        <Said>
          {search === "" && type === null && color === null
            ? ""
            : matchWords(found.length, story.tags.length)}
        </Said>
        <Filters
          thing="tag"
          filters={[
            {
              name: "Type",
              all: "All types",
              choices: TAG_TYPES.map(({ id, name }) => ({ id, name, number: having(id, typeOf) })),
              chosen: type,
              onChoose(id) {
                const chosen = TAG_TYPES.find((one) => one.id === id)?.id ?? null;
                // The arrow keys go through other types on their way.
                if (type === null && chosen !== null) countUse("tags.type");
                setType(chosen);
                sayAll(chosen, color);
              },
            },
            {
              name: "Colour",
              all: "All colours",
              // The chosen one stays when no tag has it any more, for example after Undo.
              choices: LABELS.colors
                .map((label) => ({
                  ...label,
                  id: label.color,
                  number: having(label.color, tagColor),
                }))
                .filter(({ number, id }) => number > 0 || id === color),
              chosen: color,
              onChoose(id) {
                const chosen = LABELS.colors.find((one) => one.color === id)?.color ?? null;
                if (color === null && chosen !== null) countUse("tags.color");
                setColor(chosen);
                sayAll(type, chosen);
              },
            },
          ]}
        />
        {adding ? (
          <input
            type="text"
            className={styles.name}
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
                // The button has to be there again before it can take the focus.
                flushSync(() => setAdding(false));
                newTag.current?.focus();
              }
            }}
          />
        ) : (
          <button ref={newTag} type="button" data-tag="new" onClick={() => setAdding(true)}>
            + New tag
          </button>
        )}
      </div>
      {story.tags.length === 0 && <p>No tags yet. Add one with + New tag.</p>}
      {story.tags.length > 0 && found.length === 0 && (
        <p className={styles.none}>
          No tag matches.
          <button
            type="button"
            onClick={() => {
              showAll();
              // This button is gone then.
              searchField.current?.focus();
              onSay(`All ${story.tags.length} tags show.`);
            }}
          >
            Clear search and filters
          </button>
        </p>
      )}
      {kept && <p>“{kept.name}” stays here until you select another tag.</p>}
      <div className={styles.groups}>
        {TAG_TYPES.map(({ id, name }) => {
          const tags = ofAnyType.filter(
            (tag) => tag.type === id && (tag === kept || found.includes(tag)),
          );
          return (
            tags.length > 0 && (
              <TagGroup
                key={id}
                name={name}
                tags={tags}
                {...{ story, picked, onPick, onOpenTag }}
              />
            )
          );
        })}
      </div>
    </>
  );
}

interface TagGroupProps extends Pick<TagListProps, "story" | "picked" | "onPick" | "onOpenTag"> {
  readonly name: string;
  readonly tags: readonly Tag[];
}

function TagGroup({ name, tags, story, picked, onPick, onOpenTag }: TagGroupProps) {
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
              data-tag-menu={tag.id}
              aria-pressed={tag.id === picked}
              onClick={() => onPick(tag.id)}
              onDoubleClick={() => onOpenTag(tag.id)}
            >
              <span className={styles.swatch} style={{ background: tagColor(tag) }} />
              <span className={styles.words}>
                <TagName tag={tag} />
              </span>
              <span className={styles.quiet}>{count(scenesOf(story, tag), "scene")}</span>
            </button>
            {tag.id === picked && <OpenTagButton tag={tag} onOpenTag={onOpenTag} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

const typeOf = ({ type }: Tag) => type;

function scenesOf({ scenes }: Story, tag: Tag): number {
  return scenes.filter(({ tags }) => tags.some((link) => link.tag === tag.id)).length;
}
