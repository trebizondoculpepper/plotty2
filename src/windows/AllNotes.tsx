import { useMemo, useState } from "react";
import {
  allNotes,
  partsOf,
  searchNotes,
  type FoundNote,
  type NoteSearch,
} from "../model/allNotes.ts";
import { ideaPaint } from "../ui/paint.ts";
import type { Story } from "../model/story.ts";
import { chapterTitle, sceneTitle } from "../model/titles.ts";
import { ColorFilter } from "../ui/ColorFilter.tsx";
import { Dialog } from "../ui/Dialog.tsx";
import { count } from "../ui/words.ts";
import styles from "./AllNotes.module.css";
import { divisionOf } from "../model/storyKind.ts";

interface AllNotesProps {
  readonly story: Story;
  readonly onOpen: (note: FoundNote) => void;
  readonly onClose: () => void;
}

const EVERYTHING: NoteSearch = { words: "", chapter: null, tags: [], color: null, order: "story" };

/** A list of the notes on all passages, to search and to go to them. */
export function AllNotes({ story, onOpen, onClose }: AllNotesProps) {
  const [search, setSearch] = useState(EVERYTHING);
  const notes = useMemo(() => allNotes(story), [story]);
  const found = useMemo(() => searchNotes(notes, search), [notes, search]);
  const scenes = new Set(notes.map(({ scene }) => scene.id)).size;
  const tags = story.tags.filter(({ id }) =>
    notes.some((note) => note.tags.some((tag) => tag.id === id)),
  );
  const look = (change: Partial<NoteSearch>) => setSearch((now) => ({ ...now, ...change }));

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
          {divisionOf(story).One}
          <select
            value={search.chapter ?? ""}
            onChange={({ target }) => look({ chapter: target.value === "" ? null : target.value })}
          >
            <option value="">All {divisionOf(story).many}</option>
            {story.chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                {chapterTitle(chapter, story)}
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
        {notes.length === 0
          ? "No notes yet. Highlight a passage in a scene and use + Add note."
          : found.length === 0 && "No notes match."}
      </output>
      <ul aria-label="Notes" className={styles.notes}>
        {found.map((note) => (
          <li key={note.idea.id} {...ideaPaint(note.idea)}>
            <button type="button" onClick={() => onOpen(note)}>
              <Row story={story} note={note} words={search.words} />
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

interface RowProps {
  readonly story: Story;
  readonly note: FoundNote;
  readonly words: string;
}

function Row({ story, note: { idea, scene, place, tags }, words }: RowProps) {
  const chapter = story.chapters.find(({ id }) => id === scene.chapter);
  return (
    <>
      <span>
        <b>
          <Marked text={sceneTitle(scene)} words={words} />
        </b>{" "}
        <small>· {chapter ? chapterTitle(chapter, story) : "unplaced"}</small>
      </span>{" "}
      <span>
        “<Marked text={idea.about?.passage ?? ""} words={words} />”
        {!place && <small> · passage gone</small>}
      </span>{" "}
      {idea.text.trim() !== "" && (
        <span className={styles.text}>
          <Marked text={idea.text} words={words} />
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

function Marked({ text, words }: { readonly text: string; readonly words: string }) {
  return partsOf(text, words).map((part, i) =>
    // oxlint-disable-next-line react/no-array-index-key -- the parts have nothing else, and keep nothing
    i % 2 === 1 ? <mark key={i}>{part}</mark> : part,
  );
}
