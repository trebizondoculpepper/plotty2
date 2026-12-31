import { useMemo, useRef, useState } from "react";
import { reopenIdea, resolveIdeas } from "../model/ideas.ts";
import { attempt } from "../state/attempt.ts";
import { Said } from "../ui/Said.tsx";
import { useSaid } from "../ui/useSaid.ts";
import type { ViewProps } from "../view.ts";
import { allNotes, searchNotes, type FoundNote, type NoteSearch } from "../model/allNotes.ts";
import { ideaPaint } from "../ui/paint.ts";
import { plainWords } from "../model/richText.ts";
import type { Idea, Story } from "../model/story.ts";
import { allChapters } from "../model/placement.ts";
import { chapterPlace, sceneTitle } from "../model/titles.ts";
import { Marked } from "../ui/Marked.tsx";
import { ColorFilter } from "../ui/ColorFilter.tsx";
import { Dialog } from "../ui/Dialog.tsx";
import { count } from "../ui/words.ts";
import styles from "./AllNotes.module.css";
import { divisionOf } from "../model/storyKind.ts";

interface AllNotesProps extends Pick<ViewProps, "story" | "change"> {
  readonly onOpen: (note: FoundNote) => void;
  readonly onClose: () => void;
}

const EVERYTHING: NoteSearch = {
  words: "",
  chapter: null,
  tags: [],
  color: null,
  order: "story",
  where: "board",
};

const SHOWN = [
  ["board", "Active"],
  ["retired", "Resolved"],
  [null, "All"],
] as const;

/** A list of the notes on all passages, to search and to go to them. */
export function AllNotes({ story, change, onOpen, onClose }: AllNotesProps) {
  const [search, setSearch] = useState(EVERYTHING);
  const every = useMemo(() => allNotes(story), [story]);
  const notes = useMemo(
    () => every.filter(({ idea }) => search.where === null || idea.where === search.where),
    [every, search.where],
  );
  const list = useRef<HTMLUListElement>(null);
  const shown = useRef<HTMLSelectElement>(null);
  const [said, setSaid] = useSaid();
  const found = useMemo(() => searchNotes(notes, search), [notes, search]);
  const scenes = new Set(notes.map(({ scene }) => scene.id)).size;
  // A chosen one stays when its last note goes, or it would narrow the list unseen.
  const tags = story.tags.filter(
    ({ id }) =>
      search.tags.includes(id) || notes.some((note) => note.tags.some((tag) => tag.id === id)),
  );
  const look = (wish: Partial<NoteSearch>) => setSearch((now) => ({ ...now, ...wish }));

  function turn({ id, where }: Idea, at: number) {
    const isActive = where === "board";
    const edit = isActive
      ? attempt(story, change, (now) => resolveIdeas(now, [id]))
      : attempt(story, change, (now) => reopenIdea(now, id));
    if (!edit.ok) return;
    setSaid(isActive ? "Note resolved." : "Note reopened.");
    // Among all of them it stays, and so does the focus.
    if (search.where === null) return;
    // It leaves the list with all its passages.
    const next = [...found.slice(at + 1), ...found.slice(0, at).toReversed()].find(
      ({ idea }) => idea.id !== id,
    );
    const row = next && list.current?.children[found.indexOf(next)];
    (row?.querySelector("button") ?? shown.current)?.focus();
  }

  return (
    <Dialog
      title={
        notes.length === 0
          ? "All notes"
          : `All notes: ${count(notes.length, "note")} in ${count(scenes, "scene")}`
      }
      onClose={onClose}
      buttons={
        <button type="button" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className={styles.search}>
        <label className={styles.words}>
          Search notes
          <input
            data-focus-first
            type="text"
            autoComplete="off"
            value={search.words}
            onChange={({ target }) => look({ words: target.value })}
          />
        </label>
        <label>
          Show
          <select
            ref={shown}
            value={search.where ?? "all"}
            onChange={({ target }) =>
              look({ where: SHOWN.find(([each]) => each === target.value)?.[0] ?? null })
            }
          >
            {SHOWN.map(([each, name]) => (
              <option key={name} value={each ?? "all"}>
                {name} ({every.filter(({ idea }) => each === null || idea.where === each).length})
              </option>
            ))}
          </select>
        </label>
        <label>
          {divisionOf(story).One}
          <select
            value={search.chapter ?? ""}
            onChange={({ target }) => look({ chapter: target.value === "" ? null : target.value })}
          >
            <option value="">All {divisionOf(story).many}</option>
            {allChapters(story).map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapterPlace(story, chapter.id)}
              </option>
            ))}
          </select>
        </label>
        {tags.length > 0 && (
          <>
            <label>
              Order
              <select
                value={search.order}
                onChange={({ target }) => look({ order: target.value === "tag" ? "tag" : "story" })}
              >
                <option value="story">Story order</option>
                <option value="tag">By tag</option>
              </select>
            </label>
            <fieldset aria-label="Only with these tags" className={styles.tags}>
              {tags.map(({ id, name, icon }) => {
                const isChosen = search.tags.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isChosen}
                    onClick={() =>
                      look({
                        tags: isChosen
                          ? search.tags.filter((tag) => tag !== id)
                          : [...search.tags, id],
                      })
                    }
                  >
                    {icon} {name}
                  </button>
                );
              })}
            </fieldset>
          </>
        )}
        <ColorFilter
          things="notes"
          colors={notes.map(({ idea }) => idea.color)}
          chosen={search.color}
          onChoose={(color) => look({ color })}
          others="left out"
        />
      </div>
      <output>
        {every.length === 0
          ? "No notes yet. Highlight a passage in a scene and use + Add note."
          : notes.length === 0
            ? `No ${search.where === "board" ? "active" : "resolved"} notes.`
            : found.length === 0 && "No notes match."}
      </output>
      <Said>{said}</Said>
      <ul ref={list} aria-label="Notes" className={styles.notes}>
        {found.map((note, at) => {
          const { idea } = note;
          const isActive = idea.where === "board";
          const verb = isActive ? "Resolve" : "Reopen";
          const row = <Row story={story} note={note} words={search.words} />;
          return (
            <li key={note.passage.id} {...ideaPaint(idea)}>
              {isActive ? (
                <button type="button" className={styles.note} onClick={() => onOpen(note)}>
                  {row}
                </button>
              ) : (
                // Nothing in the scene shows it until it is reopened.
                <div className={styles.note}>{row}</div>
              )}
              <button
                type="button"
                aria-label={`${verb} the note on “${note.passage.words}”`}
                onClick={() => turn(idea, at)}
              >
                {verb}
              </button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

interface RowProps {
  readonly story: Story;
  readonly note: FoundNote;
  readonly words: string;
}

function Row({ story, note: { idea, passage, scene, place, tags }, words }: RowProps) {
  return (
    <>
      <span>
        <b>
          <Marked text={sceneTitle(scene)} words={words} />
        </b>{" "}
        <small>
          · {chapterPlace(story, scene.chapter)}
          {idea.where === "retired" && " · Resolved"}
        </small>
      </span>{" "}
      <span>
        “<Marked text={passage.words} words={words} />”{!place && <small> · passage gone</small>}
      </span>{" "}
      {idea.text !== "" && (
        <span className={styles.text}>
          <Marked text={plainWords(idea.text)} words={words} />
        </span>
      )}{" "}
      {tags.length > 0 && (
        <small>
          {tags.length === 1 ? "Tag" : "Tags"}:{" "}
          <Marked text={tags.map(({ name }) => name).join(", ")} words={words} />
        </small>
      )}
    </>
  );
}
