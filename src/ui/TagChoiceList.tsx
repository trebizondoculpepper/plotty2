import { TagName } from "./TagName.tsx";
import { useId, useState, type ReactNode } from "react";
import { TAG_TYPES, type TagType } from "../model/tagTypes.ts";
import { chooseTags, isChosen, THREAD_ORDERS, type ThreadOrder } from "../model/tagChoice.ts";
import { isFoundBy, tagColor } from "../model/tags.ts";
import type { Thread } from "../model/threads.ts";
import type { ViewProps } from "../view.ts";
import { count, matchWords } from "./words.ts";
import { Said } from "./Said.tsx";
import { NewTag } from "./NewTag.tsx";
import styles from "./TagChoiceList.module.css";
import { useSaid } from "./useSaid.ts";

const ORDERS: Readonly<Record<ThreadOrder, string>> = {
  introduction: "By introduction",
  "last seen": "By last seen",
  name: "By name",
};

interface TagChoiceListProps extends Pick<
  ViewProps,
  "story" | "change" | "tagChoice" | "onTagChoice" | "onOpenTag"
> {
  /** Of the tags to choose from, in the order that is chosen. */
  readonly threads: readonly Thread[];
  /** The tag that stands out. */
  readonly picked: string | null;
  readonly onPick: (id: string) => void;
  /** Called when a tag was added here. Without it, a new tag wouldn't show up in this list. */
  readonly onAdded?: () => void;
  /** Another way to find tags, beside the search. */
  readonly filter?: ReactNode;
}

/** Tags by type, each with a tick that says whether its thread shows. */
export function TagChoiceList({
  story,
  change,
  threads,
  tagChoice,
  onTagChoice,
  picked,
  onPick,
  onOpenTag,
  onAdded,
  filter,
}: TagChoiceListProps) {
  const [search, setSearch] = useState("");
  const [said, setSaid] = useSaid();
  const found = threads.filter(({ tag }) => isFoundBy(tag, search));
  const show = (some: readonly Thread[], on: boolean) => {
    if (some.length > 0) {
      const [is, are] = on ? ["shows", "show"] : ["is hidden", "are hidden"];
      setSaid(`${count(some.length, "tag")} ${some.length === 1 ? is : are}.`);
    }
    onTagChoice((choice) =>
      chooseTags(
        choice,
        some.map(({ tag }) => tag.id),
        on,
      ),
    );
  };
  return (
    <section aria-label="Tags to show" className={styles.list}>
      <input
        type="search"
        aria-label="Search tags"
        placeholder="Search tags…"
        value={search}
        onChange={({ target }) => {
          setSearch(target.value);
          const many = threads.filter(({ tag }) => isFoundBy(tag, target.value)).length;
          setSaid(target.value === "" ? "" : matchWords(many, threads.length));
        }}
      />
      <Said>{said}</Said>
      {filter}
      <label>
        Order
        <select
          value={tagChoice.order}
          onChange={({ target }) => {
            const order = THREAD_ORDERS.find((each) => each === target.value);
            if (order) onTagChoice((choice) => ({ ...choice, order }));
          }}
        >
          {THREAD_ORDERS.map((order) => (
            <option key={order} value={order}>
              {ORDERS[order]}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.row}>
        <button type="button" onClick={() => show(found, true)}>
          All
        </button>
        <button type="button" onClick={() => show(found, false)}>
          None
        </button>
        {onAdded && (
          <NewTag
            story={story}
            change={change}
            onAdded={() => {
              setSearch("");
              onAdded();
            }}
          />
        )}
      </div>
      {found.length === 0 && <p>No tag matches.</p>}
      <div className={styles.groups}>
        {TAG_TYPES.map((type) => {
          const some = found.filter(({ tag }) => tag.type === type.id);
          return (
            some.length > 0 && (
              <Group
                key={type.id}
                type={type}
                threads={some}
                chosen={some.filter((thread) => isChosen(tagChoice, thread))}
                onShow={show}
                picked={picked}
                onPick={onPick}
                onOpenTag={onOpenTag}
              />
            )
          );
        })}
      </div>
    </section>
  );
}

interface GroupProps extends Pick<
  TagChoiceListProps,
  "threads" | "picked" | "onPick" | "onOpenTag"
> {
  readonly type: TagType;
  readonly chosen: readonly Thread[];
  readonly onShow: (threads: readonly Thread[], on: boolean) => void;
}

function Group({ type, threads, chosen, onShow, picked, onPick, onOpenTag }: GroupProps) {
  const id = useId();
  const all = chosen.length === threads.length;
  return (
    <section aria-labelledby={id}>
      <h3>
        <label className={styles.tick}>
          <input
            ref={(box) => {
              if (box) box.indeterminate = chosen.length > 0 && !all;
            }}
            type="checkbox"
            aria-label={`Show all of ${type.name}`}
            checked={all}
            onChange={() => onShow(threads, !all)}
          />
          <span id={id}>{type.name}</span>
        </label>
      </h3>
      <ul>
        {threads.map((thread) => {
          const { tag } = thread;
          const isShown = chosen.includes(thread);
          return (
            <li key={tag.id}>
              <label className={styles.tick}>
                <input
                  type="checkbox"
                  aria-label={`Show ${tag.name}`}
                  checked={isShown}
                  onChange={() => onShow([thread], !isShown)}
                />
              </label>
              <button
                type="button"
                className={styles.tag}
                aria-pressed={tag.id === picked}
                onClick={() => onPick(tag.id)}
                onDoubleClick={() => onOpenTag(tag.id)}
              >
                <span className={styles.swatch} style={{ background: tagColor(tag) }} />
                <span className={styles.name}>
                  <TagName tag={tag} />
                </span>
              </button>
              {tag.id === picked && (
                <button
                  type="button"
                  aria-label={`Open the tag ${tag.name}`}
                  title="Open this tag"
                  onClick={() => onOpenTag(tag.id)}
                >
                  ✎
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
