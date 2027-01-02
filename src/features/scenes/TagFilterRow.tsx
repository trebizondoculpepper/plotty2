import { TAG_TYPES } from "../../model/tagTypes.ts";
import { TagName } from "../../ui/TagName.tsx";
import { useId, useRef, useState } from "react";
import { shownScenes } from "../../model/chapters.ts";
import type { Tag } from "../../model/story.ts";
import { hasTag } from "../../model/tagFilter.ts";
import { addTag, deleteTag, tagColor } from "../../model/tags.ts";
import { attempt } from "../../state/attempt.ts";
import { textOn } from "../../theme/colors.ts";
import { nameOfLabel } from "../../theme/palettes.ts";
import { ColorFilter } from "../../ui/ColorFilter.tsx";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { Said } from "../../ui/Said.tsx";
import { useHint } from "../../ui/useHint.ts";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./TagFilterRow.module.css";
import { useSaid } from "../../ui/useSaid.ts";
import { Tip } from "../../ui/Tip.tsx";
import { TouchWord } from "../../ui/TouchWord.tsx";

type TagFilterRowProps = Pick<
  ViewProps,
  | "story"
  | "change"
  | "chosenChapters"
  | "filter"
  | "onFilter"
  | "onFilterColor"
  | "onClearFilter"
  | "onLibrary"
>;

const ALL = "";

/** The tags as chips. Clicking one fades the scenes without it. */
export function TagFilterRow(props: TagFilterRowProps) {
  const { story, change, chosenChapters, filter, onFilter, onLibrary } = props;
  const { onFilterColor, onClearFilter } = props;
  const label = useId();
  const field = useRef<HTMLInputElement>(null);
  const [typeId, setTypeId] = useState(ALL);
  const [hint, showHint] = useHint();
  const [said, setSaid] = useSaid();
  const types = TAG_TYPES.filter(({ id }) => story.tags.some(({ type }) => type === id));
  // The menu goes when there is nothing to choose, and then it chooses nothing.
  const type = types.length > 1 ? types.find(({ id }) => id === typeId) : undefined;
  const tags = story.tags.filter((tag) => type === undefined || tag.type === type.id);
  const shown = story.scenes.filter(shownScenes(story, chosenChapters));

  // The page itself says what only a stamp filters.
  const what =
    filter.tag || filter.color !== null
      ? [
          filter.tag && `tagged ${filter.tag.name}`,
          filter.stamp && `with the stamp “${filter.stamp.name}”`,
          filter.color !== null && `coloured ${nameOfLabel(filter.color)}`,
        ].filter(Boolean)
      : [];

  function add(name: string) {
    const edit = attempt(story, change, (now) => addTag(now, name, type?.id));
    if (!edit.ok) return;
    if (edit.story === story) showHint(`There is already a tag “${edit.thing.name}”.`);
    else {
      if (field.current) field.current.value = "";
      setSaid(`${edit.thing.name} added.`);
    }
  }

  function remove(tag: Tag) {
    attempt(story, change, (now) => deleteTag(now, tag.id));
    // The button that had the focus goes with the tag.
    field.current?.focus();
    setSaid(`${tag.name} deleted.`);
  }

  return (
    <section aria-labelledby={label} className={styles.filter}>
      <div className={styles.row}>
        <strong id={label}>Tags</strong>
        {tags.length > 0 && (
          <ul>
            {tags.map((tag) => {
              const used = story.scenes.filter((scene) => hasTag(scene, tag.id)).length;
              const isOn = tag.id === filter.tag?.id;
              return (
                <li
                  key={tag.id}
                  data-on={isOn}
                  style={{ background: tagColor(tag), color: textOn(tagColor(tag)) }}
                >
                  <button
                    type="button"
                    aria-pressed={isOn}
                    onClick={() => onFilter(isOn ? null : tag.id)}
                  >
                    {isOn && <span aria-hidden="true">✓ </span>}
                    <TagName tag={tag} /> {used}
                  </button>
                  {used > 0 ? (
                    <ConfirmButton
                      label="×"
                      word="Delete"
                      name={`Delete ${tag.name} from ${count(used, "scene")}`}
                      question="delete?"
                      asks={`Delete ${tag.name} from ${count(used, "scene")}?`}
                      onConfirm={() => remove(tag)}
                    />
                  ) : (
                    <Tip>
                      <button
                        type="button"
                        aria-label={`Delete ${tag.name}`}
                        onClick={() => remove(tag)}
                      >
                        ×<TouchWord>Delete</TouchWord>
                      </button>
                    </Tip>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <input
          ref={field}
          type="text"
          aria-label="Add tag"
          placeholder="Add tag…"
          autoComplete="off"
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            add(event.currentTarget.value);
          }}
        />
        {types.length > 1 && (
          <select
            aria-label="Type of the tags"
            value={type?.id ?? ALL}
            onChange={({ target }) => setTypeId(target.value)}
          >
            <option value={ALL}>Type: all</option>
            {types.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
        <button type="button" onClick={onLibrary}>
          Library…
        </button>
        <ColorFilter
          things="scenes"
          colors={story.scenes.map(({ color }) => color)}
          chosen={filter.color}
          onChoose={onFilterColor}
        />
      </div>
      <output>{hint}</output>
      <Said>{said}</Said>
      {/* It is there before it has words, so that they are said. */}
      <div className={what.length > 0 ? styles.news : undefined}>
        <output>
          {what.length > 0 && (
            <>
              Filtering: scenes {what.join(" and ")} —{" "}
              {shown.filter(({ id }) => !filter.faded.has(id)).length} of {shown.length} shown,
              others dimmed
            </>
          )}
        </output>
        {what.length > 0 && (
          <button type="button" onClick={onClearFilter}>
            Clear filter
          </button>
        )}
      </div>
    </section>
  );
}
