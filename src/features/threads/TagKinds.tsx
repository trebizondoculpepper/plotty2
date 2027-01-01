import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Popover } from "react-aria-components/Popover";
import type { Tag } from "../../model/story.ts";
import { TAG_TYPE_IDS, TAG_TYPES, type TagTypeId } from "../../model/tagTypes.ts";
import { Said } from "../../ui/Said.tsx";
import menu from "../../ui/SceneMenu.module.css";
import { useSaid } from "../../ui/useSaid.ts";
import { count, matchWords } from "../../ui/words.ts";
import { showsKind } from "./showsKind.ts";
import styles from "./TagKinds.module.css";

interface TagKindsProps {
  readonly tags: readonly Tag[];
  /** The kinds that show. With none, all but Utility do. */
  readonly chosen: readonly TagTypeId[];
  readonly onChoose: (kinds: readonly TagTypeId[]) => void;
}

/** Chooses of which kinds the tags show. */
export function TagKinds({ tags, chosen, onChoose }: TagKindsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [said, setSaid] = useSaid();
  const button = useRef<HTMLButtonElement>(null);
  const namesId = useId();
  const names = TAG_TYPES.filter(({ id }) => chosen.includes(id)).map(({ name }) => name);
  const isSome = names.length > 1 && names.length < TAG_TYPES.length;
  const summary = isSome ? `${names.length} of ${TAG_TYPES.length}` : nameOf(names);

  function choose(kinds: readonly TagTypeId[]) {
    onChoose(kinds);
    const found = tags.filter(({ type }) => showsKind(kinds, type));
    setSaid(matchWords(found.length, tags.length));
  }

  return (
    <div>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-describedby={isSome ? namesId : undefined}
        title={isSome ? names.join(", ") : undefined}
        onClick={() => setIsOpen(true)}
      >
        Tag kind: {summary} <span aria-hidden="true">▾</span>
      </button>
      {isSome && (
        <span id={namesId} hidden>
          {names.join(", ")}
        </span>
      )}
      <Said>{said}</Said>
      <Popover
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        triggerRef={button}
        placement="bottom start"
        aria-label="Choose tag kinds"
        className={menu.popover}
      >
        <KindList tags={tags} chosen={chosen} onChoose={choose} />
      </Popover>
    </div>
  );
}

/** In words, what shows with no kind, one of them or all of them chosen. */
const nameOf = (names: readonly string[]) =>
  names.length > 1 ? "All" : (names[0] ?? "All but Utility");

const STEPS: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

function KindList({ tags, chosen, onChoose }: TagKindsProps) {
  const list = useRef<HTMLDivElement>(null);
  const hasAll = chosen.length === TAG_TYPES.length;
  /** The checkbox that Tab reaches. Null for the first one. */
  const [at, setAt] = useState<TagTypeId | "all" | null>(
    hasAll ? "all" : (TAG_TYPES.find(({ id }) => chosen.includes(id))?.id ?? null),
  );
  useLayoutEffect(() => {
    list.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
  }, []);

  function onKeyDown(event: KeyboardEvent) {
    const boxes = [...(list.current?.querySelectorAll("input") ?? [])];
    const now = boxes.findIndex((box) => box === event.target);
    const step = STEPS[event.key];
    const to = { Home: 0, End: boxes.length - 1 }[event.key] ?? (step && now + step);
    if (now < 0 || to === undefined) return;
    event.preventDefault();
    boxes.at(to % boxes.length)?.focus();
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the checkboxes take the keys
    <div ref={list} className={styles.list} onKeyDown={onKeyDown}>
      <label>
        <input
          type="checkbox"
          checked={chosen.length === 0}
          tabIndex={at === null ? 0 : -1}
          onFocus={() => setAt(null)}
          onChange={() => onChoose([])}
        />
        All but Utility
      </label>
      <label>
        <input
          type="checkbox"
          checked={hasAll}
          tabIndex={at === "all" ? 0 : -1}
          onFocus={() => setAt("all")}
          onChange={() => onChoose(hasAll ? [] : TAG_TYPE_IDS)}
        />
        All kinds
      </label>
      {TAG_TYPES.map(({ id, name }) => {
        const isChosen = chosen.includes(id);
        const number = tags.filter(({ type }) => type === id).length;
        return (
          <label key={id}>
            <input
              type="checkbox"
              aria-label={`${name}, ${count(number, "tag")}`}
              checked={isChosen}
              tabIndex={at === id ? 0 : -1}
              onFocus={() => setAt(id)}
              onChange={() =>
                onChoose(isChosen ? chosen.filter((each) => each !== id) : [...chosen, id])
              }
            />
            {name} ({number})
          </label>
        );
      })}
    </div>
  );
}
