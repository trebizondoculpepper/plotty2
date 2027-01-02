// The browser's own lists can't show a result in several lines, or groups that narrow the list.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import {
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import {
  countKinds,
  notesToBrowse,
  searchable,
  searchStory,
  SEARCH_KINDS,
  type Found,
} from "../model/search.ts";
import type { Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { keysAreTaken } from "../ui/keys.ts";
import { Marked } from "../ui/Marked.tsx";
import { count } from "../ui/words.ts";
import { findCommands, type Command, type FoundCommand } from "./commands.ts";
import styles from "./Search.module.css";
import { canHaveFocus } from "../ui/canHaveFocus.ts";
import { Tip } from "../ui/Tip.tsx";

/** What the app can do stands after what the story has. */
const KINDS = [...SEARCH_KINDS, "commands"] as const;
type SearchKind = (typeof KINDS)[number];
type Hit = Found | FoundCommand;

interface SearchProps {
  readonly story: Story;
  /** What the app can do now. */
  readonly commandsNow: () => readonly Command[];
  /** Takes the author to a result, for these words. */
  readonly onOpen: (found: Found, words: string) => void;
  /** Opens the window with all notes. */
  readonly onAllNotes: () => void;
  /** Gives the focus to something, when what had it before is gone. */
  readonly focusElsewhere: () => void;
}

/** How many results of each kind show together, and how many of one kind at a time. */
const FEW = 4;
const MANY = 50;
/** How long after the last key the number of results is said, in milliseconds. */
const SETTLED = 700;

/** Finds anything in the story, from any view. It is a small field until it is used. */
export function Search({ story, commandsNow, onOpen, onAllNotes, focusElsewhere }: SearchProps) {
  const [words, setWords] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  /** What had the focus before the author came here. */
  const before = useRef<Element | null>(null);

  const onShortcut = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key.toLowerCase() !== "k" || event.altKey || event.shiftKey) return;
    if (event.metaKey === event.ctrlKey || keysAreTaken(event.target)) return;
    // On a Mac, Ctrl and K delete the rest of a line.
    if (event.ctrlKey && navigator.userAgent.includes("Mac")) return;
    event.preventDefault();
    field.current?.focus();
    field.current?.select();
  });
  useEffect(() => {
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);
  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = ({ target }: PointerEvent) => {
      if (!(target instanceof Node && root.current?.contains(target))) setIsOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [isOpen]);

  /** Closes it, with the focus where it was. */
  function leave() {
    setIsOpen(false);
    const from = before.current;
    if (canHaveFocus(from)) from.focus();
    else focusElsewhere();
    if (root.current?.contains(document.activeElement)) focusElsewhere();
  }

  return (
    <div className={styles.place}>
      <search
        ref={root}
        aria-label="The whole story"
        data-open={isOpen}
        className={styles.search}
        onFocus={({ relatedTarget }: FocusEvent) => {
          if (relatedTarget instanceof Node && root.current?.contains(relatedTarget)) return;
          if (!isOpen) before.current = relatedTarget;
        }}
        onBlur={({ relatedTarget }: FocusEvent) => {
          // A click on nothing, or on another window of the computer, has no target.
          if (relatedTarget instanceof Node && !root.current?.contains(relatedTarget)) {
            setIsOpen(false);
          }
        }}
      >
        <Panel
          story={story}
          commandsNow={commandsNow}
          words={words}
          isOpen={isOpen}
          field={field}
          onWords={(typed) => {
            setWords(typed);
            setIsOpen(true);
          }}
          onStart={() => setIsOpen(true)}
          onLeave={leave}
          onOpen={(found, typed) => {
            leave();
            if (found.kind !== "commands") {
              onOpen(found, typed);
              return;
            }
            found.run();
            // Undo can take away what had the focus.
            requestAnimationFrame(() => {
              if (document.activeElement === document.body) focusElsewhere();
            });
          }}
          onAllNotes={() => {
            leave();
            onAllNotes();
          }}
        />
      </search>
    </div>
  );
}

interface PanelProps {
  readonly story: Story;
  readonly commandsNow: () => readonly Command[];
  readonly words: string;
  readonly isOpen: boolean;
  readonly field: RefObject<HTMLInputElement | null>;
  readonly onWords: (words: string) => void;
  readonly onStart: () => void;
  readonly onLeave: () => void;
  /** With the words that it was found for, which can be older than those in the field. */
  readonly onOpen: (found: Hit, typed: string) => void;
  readonly onAllNotes: () => void;
}

/** A line in the list: a result, or what leads to more of them. */
type Line =
  | { readonly does: "open"; readonly found: Hit }
  | { readonly does: "narrow"; readonly kind: SearchKind; readonly label: string }
  | { readonly does: "more" | "notes"; readonly label: string };

interface Group {
  readonly kind: SearchKind;
  readonly lines: readonly Line[];
}

function Panel(props: PanelProps) {
  const {
    story,
    commandsNow,
    words,
    isOpen,
    field,
    onWords,
    onStart,
    onLeave,
    onOpen,
    onAllNotes,
  } = props;
  const id = useId();
  const [kind, setKind] = useState<SearchKind | null>(null);
  const [limit, setLimit] = useState(MANY);
  const [active, setActive] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  const names = kindNames(story);

  // Typing goes on while a long story is searched.
  const wanted = useDeferredValue(words);
  const isEmpty = wanted.trim() === "";
  const entries = useMemo(() => (isOpen ? searchable(story) : []), [isOpen, story]);
  const inStory = useMemo(
    () => (isEmpty ? notesToBrowse(entries) : searchStory(entries, wanted)),
    [entries, wanted, isEmpty],
  );
  const inApp = isOpen ? findCommands(commandsNow(), wanted) : [];
  const all = [...inStory, ...inApp];
  const counts = { ...countKinds(inStory), commands: inApp.length };
  // Also with resolved ones only, which the list can reopen.
  const hasNotes = story.ideas.some(({ passages }) => passages.length > 0);
  const isBrowsing = isEmpty && kind !== "notes" && kind !== "commands";
  const groups = isBrowsing ? [] : groupsOf(all, { kind, limit, names, hasNotes });
  const lines = groups.flatMap((group) => group.lines);
  // Right after a letter the list is still that of the words before it.
  const isBehind = wanted !== words;
  const reached = !isBehind && active < lines.length ? active : -1;
  const news = isBrowsing ? "" : newsOf({ all, counts, kind, names, isEmpty, hasNotes });
  const said = useSettled(isOpen ? news : "");

  useEffect(() => {
    if (reached >= 0) {
      list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    }
  }, [reached]);

  function narrow(to: SearchKind | null) {
    setKind(to);
    setLimit(MANY);
    setActive(-1);
  }

  function run(line: Line, typed: string) {
    if (line.does === "open") onOpen(line.found, typed);
    else if (line.does === "narrow") narrow(line.kind);
    else if (line.does === "more") setLimit(limit + MANY);
    else onAllNotes();
  }

  function linesFor(typed: string): readonly Line[] {
    const isNothing = typed.trim() === "";
    if (isNothing && kind !== "notes" && kind !== "commands") return [];
    const texts = isNothing ? notesToBrowse(entries) : searchStory(entries, typed);
    const found = [...texts, ...findCommands(commandsNow(), typed)];
    return groupsOf(found, { kind, limit, names, hasNotes }).flatMap((group) => group.lines);
  }

  function onKeyDown(event: KeyboardEvent) {
    // Return also ends a word that is being composed, such as one in Japanese.
    if (event.nativeEvent.isComposing) return;
    const isMove =
      (["ArrowDown", "ArrowUp"].includes(event.key) ||
        (event.altKey && ["Home", "End"].includes(event.key))) &&
      !(event.metaKey || event.ctrlKey || event.shiftKey);
    // Each letter comes here too, and searching a long story for it would hold up the typing.
    if (!isMove && event.key !== "Enter") return;
    // The keys go by what is typed, also while the list on the page is that of older words.
    const now = isBehind ? linesFor(words) : lines;
    const at = active < now.length ? active : -1;
    if (event.key === "Enter") {
      event.preventDefault();
      const line = now[Math.max(at, 0)];
      if (isOpen && line) run(line, words);
      else onStart();
      return;
    }
    const last = now.length - 1;
    const next = {
      ArrowDown: at === last ? 0 : at + 1,
      ArrowUp: at <= 0 ? last : at - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onStart();
    setActive(next);
  }

  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape works anywhere in it */}
      <div
        className={styles.all}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          onLeave();
        }}
      >
        <div className={styles.field}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="6.5" cy="6.5" r="4.5" />
            <path d="M10 10l4.5 4.5" />
          </svg>
          <input
            ref={field}
            type="text"
            role="combobox"
            aria-label="Search"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={isOpen ? `${id}-list` : undefined}
            aria-activedescendant={isOpen && reached >= 0 ? `${id}-${reached}` : undefined}
            aria-keyshortcuts="Meta+K Control+K"
            placeholder="Search"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            value={words}
            onChange={({ target }) => {
              setActive(-1);
              setLimit(MANY);
              onWords(target.value);
            }}
            onFocus={onStart}
            onClick={onStart}
            onKeyDown={onKeyDown}
          />
          {isOpen && words !== "" && (
            <Tip>
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setActive(-1);
                  onWords("");
                  field.current?.focus();
                }}
              >
                ×
              </button>
            </Tip>
          )}
        </div>
        {isOpen && (
          <div className={styles.panel}>
            <fieldset aria-label="Search in" className={styles.kinds}>
              {[null, ...KINDS].map((each) => (
                <button
                  key={each ?? "all"}
                  type="button"
                  aria-pressed={kind === each}
                  onClick={() => narrow(each)}
                >
                  {each === null ? "All" : names[each]}
                  {!isEmpty &&
                    ` ${(each === null ? all.length : counts[each]).toLocaleString("en")}`}
                </button>
              ))}
            </fieldset>
            <p className={styles.news}>
              {isBrowsing
                ? "Type to search everything you wrote in this story, and what Plotty can do."
                : news}
            </p>
            <div ref={list} id={`${id}-list`} role="listbox" aria-label="Results">
              {groups.map((group, at) => {
                const start = groups.slice(0, at).reduce((sum, each) => sum + each.lines.length, 0);
                return (
                  <div key={group.kind} role="group" aria-label={names[group.kind]}>
                    <div aria-hidden="true" className={styles.name}>
                      {names[group.kind]}
                    </div>
                    {group.lines.map((line, i) => (
                      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, react/no-array-index-key -- the field has the keys, and a line keeps nothing
                      <div
                        key={start + i}
                        id={`${id}-${start + i}`}
                        role="option"
                        tabIndex={-1}
                        aria-selected={start + i === reached}
                        className={styles.line}
                        // The focus stays in the field.
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => run(line, wanted)}
                      >
                        {line.does === "open" ? (
                          <Result found={line.found} words={wanted} />
                        ) : (
                          line.label
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <output className={styles.unseen}>{said}</output>
    </>
  );
}

function Result({ found, words }: { readonly found: Hit; readonly words: string }) {
  const { title, where, place, excerpt, more } = found;
  return (
    <>
      <b>
        <Marked text={title} words={words} />
      </b>{" "}
      <small>{[where, place].filter((part) => part !== "").join(" · ")}</small>
      {excerpt !== "" && excerpt !== title && (
        <span className={styles.excerpt}>
          {" "}
          <Marked text={excerpt} words={words} />
        </span>
      )}
      {more > 0 && <small> and {more.toLocaleString("en")} more</small>}
    </>
  );
}

type Names = Readonly<Record<SearchKind, string>>;

function kindNames(story: Story): Names {
  return {
    scenes: "Scenes",
    text: "Text",
    chapters: divisionOf(story).Many,
    tags: "Tags",
    ideas: "Ideas",
    notes: "Notes",
    story: "Story",
    commands: "Commands",
  };
}

interface Showing {
  readonly kind: SearchKind | null;
  readonly limit: number;
  readonly names: Names;
  readonly hasNotes: boolean;
}

function groupsOf(
  all: readonly Hit[],
  { kind, limit, names, hasNotes }: Showing,
): readonly Group[] {
  return KINDS.filter((each) => kind === null || kind === each).flatMap((each) => {
    const found = all.filter((one) => one.kind === each);
    // A line that shows all is no use where it stands for a single result.
    const most = kind === null ? (found.length === FEW + 1 ? FEW + 1 : FEW) : limit;
    const lines: Line[] = found.slice(0, most).map((one) => ({ does: "open", found: one }));
    if (found.length > most) {
      const number = found.length.toLocaleString("en");
      if (kind === null) {
        lines.push({ does: "narrow", kind: each, label: `Show all ${number} in ${names[each]}` });
      } else {
        lines.push({ does: "more", label: `Show more of ${number}` });
      }
    }
    // Its filters can find what words don't.
    if (kind === "notes" && hasNotes) {
      lines.push({ does: "notes", label: "Filter and sort notes…" });
    }
    return lines.length === 0 ? [] : [{ kind: each, lines }];
  });
}

interface News extends Pick<Showing, "kind" | "names" | "hasNotes"> {
  readonly isEmpty: boolean;
  readonly all: readonly Hit[];
  readonly counts: Readonly<Record<SearchKind, number>>;
}

function newsOf({ all, counts, kind, names, isEmpty, hasNotes }: News): string {
  if (isEmpty && kind === "commands") return `${count(counts.commands, "command")}.`;
  if (isEmpty && counts.notes > 0) return `${count(counts.notes, "note")}.`;
  if (isEmpty)
    return hasNotes
      ? "All notes are resolved."
      : "No notes yet. Highlight a passage in a scene and use + Add note.";
  if (all.length === 0) return "Nothing found.";
  if (kind !== null) {
    const here = counts[kind];
    if (here > 0) return `${count(here, "result")} in ${names[kind]}.`;
    return `Nothing in ${names[kind]}. ${all.length.toLocaleString("en")} elsewhere.`;
  }
  const parts = KINDS.filter((each) => counts[each] > 0).map(
    (each) => `${counts[each].toLocaleString("en")} in ${names[each]}`,
  );
  return `${count(all.length, "result")}: ${parts.join(", ")}.`;
}

/** Words that a screen reader hears only once they stay the same for a moment. */
function useSettled(words: string): string {
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSettled(words), SETTLED);
    return () => clearTimeout(timer);
  }, [words]);
  return settled === words ? settled : "";
}
