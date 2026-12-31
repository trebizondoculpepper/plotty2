import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { TextColoringContext } from "../editor/coloring.ts";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import { chapterHeading } from "../model/chapters.ts";
import { recolor } from "../model/recolor.ts";
import { editChapter, type Chapter, type Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { attempt } from "../state/attempt.ts";
import { drafted, isOvertaken, type ChapterDraft } from "../state/inspectors.ts";
import { LABELS } from "../theme/palettes.ts";
import { usePartName } from "../ui/partName.ts";
import { LinkedIdeas } from "./LinkedIdeas.tsx";
import { chapterTitle } from "../model/titles.ts";
import { Palette } from "../ui/Palette.tsx";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import styles from "./ChapterInspector.module.css";

interface ChapterInspectorProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  readonly chapter: Chapter;
  readonly place: InspectorPlace;
  readonly focusCount: number;
  /** What was changed here and isn't saved yet. */
  readonly draft: ChapterDraft;
  readonly onDraft: (draft: ChapterDraft) => void;
  /** The chapter that was selected meanwhile, which this goes to once nothing here is unsaved. */
  readonly awaited: Chapter | null;
  readonly onInspectIdea: (id: string) => void;
  /** The changes were saved, or given up with "Cancel". */
  readonly onDone: () => void;
  readonly onClose: () => void;
}

const WIDTH = 480;
const LIMITS = { min: { width: 320, height: 240 }, max: { width: 1000, height: 1000 } };
const FIELDS = ["title", "notes", "color"] as const;
const WORDS = { title: "title", notes: "notes", color: "colour" };

/** The title, the notes and the colour of a chapter. Nothing changes until they are saved. */
export function ChapterInspector(props: ChapterInspectorProps) {
  const { story, change, chapter, place, focusCount, draft, onDraft } = props;
  const { awaited, onDone, onClose } = props;
  const form = useId();
  const area = useRef<HTMLDivElement>(null);
  /** The chapter whose changes it asks about. */
  const [asked, setAsked] = useState<string | null>(null);
  const back = useRef<HTMLElement>(null);
  const isChanged = FIELDS.some((field) => draft[field] && draft[field].to !== chapter[field]);
  const isAsking = asked === chapter.id && isChanged;
  // What it asked about is gone, or this has gone to another chapter.
  if (asked !== null && !isAsking) setAsked(null);
  const overtaken = FIELDS.filter((field) => isOvertaken(draft, chapter, field));
  const { one, One } = divisionOf(story);

  function keepEditing() {
    flushSync(() => setAsked(null));
    back.current?.focus();
  }

  function edit<Field extends keyof ChapterDraft>(field: Field, to: Chapter[Field]) {
    onDraft(drafted(draft, chapter, field, to));
  }

  function save() {
    // Only what was changed here, since the rest can have changed elsewhere.
    const { title, notes, color } = draft;
    if (isChanged) {
      attempt(story, change, (now) => {
        const done = editChapter(now, chapter.id, {
          ...(title && { title: title.to.trim() }),
          ...(notes && { notes: notes.to }),
        });
        return done.ok && color ? recolor(done.story, "chapters", [chapter.id], color.to) : done;
      });
    }
    onDone();
  }

  function askOrClose() {
    if (!isChanged) return onClose();
    if (!isAsking && document.activeElement instanceof HTMLElement) {
      back.current = document.activeElement;
    }
    setAsked(chapter.id);
  }

  const about = chapterHeading(story, chapter);
  /** With another chapter open, its buttons say which one they are of. */
  const named = (words: string) => (place.isOneOfSeveral ? `${words}: ${about}` : undefined);

  return (
    <FloatingWindow
      label={`${One} Inspector`}
      title={about}
      about={about}
      name="chapter"
      start={{ x: window.innerWidth - WIDTH - 24, y: 120, width: WIDTH, height: 600 }}
      limits={LIMITS}
      inspector={place}
      focusCount={focusCount}
      onClose={askOrClose}
      onEscape={isAsking ? keepEditing : askOrClose}
      footer={
        <>
          {isAsking && (
            <>
              <p role="alert">Some changes aren’t saved.</p>
              <button
                ref={focusOn}
                type="button"
                aria-label={named("Keep editing")}
                onClick={keepEditing}
              >
                Keep editing
              </button>
              <button type="button" aria-label={named("Discard changes")} onClick={onClose}>
                Discard changes
              </button>
            </>
          )}
          {/* They stay, so that one of them can have the focus back. */}
          <button type="button" aria-label={named("Cancel")} hidden={isAsking} onClick={onDone}>
            Cancel
          </button>
          <button type="submit" aria-label={named("Save")} form={form} hidden={isAsking}>
            Save
          </button>
        </>
      }
    >
      <div ref={area} className={styles.fields}>
        <form
          id={form}
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <label>
            Title
            <input
              data-first
              type="text"
              autoComplete="off"
              value={draft.title?.to ?? chapter.title}
              onChange={({ target }) => edit("title", target.value)}
            />
          </label>
        </form>
        <div role="alert" className={styles.overtaken}>
          {overtaken.map((field) => (
            <p key={field}>
              The {WORDS[field]} of this {one} changed somewhere else meanwhile. Saving puts yours
              in {field === "notes" ? "their" : "its"} place.{" "}
              <button
                type="button"
                onClick={() => {
                  edit(field, chapter[field]);
                  area.current?.querySelector("input")?.focus();
                }}
              >
                Use the newer {WORDS[field]}
              </button>
            </p>
          ))}
          {awaited && (
            <p>
              Some changes aren’t saved, so this stays here. With “Save” or “Cancel” it goes to “
              {chapterTitle(awaited, story)}”.
            </p>
          )}
        </div>
        <Part name="Notes">
          {/* Words get their colours in the Jotter. */}
          <TextColoringContext value={null}>
            <RichTextEditor
              key={chapter.id}
              label={`Notes on this ${one}`}
              size="note"
              placeholder="Jot something down..."
              value={draft.notes?.to ?? chapter.notes}
              onChange={(notes) => edit("notes", notes)}
            />
          </TextColoringContext>
        </Part>
        <LinkedIdeas
          key={chapter.id}
          story={story}
          change={change}
          link={{ kind: "chapter", id: chapter.id }}
          name={chapterTitle(chapter, story)}
          onInspect={props.onInspectIdea}
        />
        <Part name="Colour">
          <Palette
            none="No colour"
            table={LABELS}
            label="Labels"
            color={draft.color ? draft.color.to : chapter.color}
            isOff={false}
            onPick={(color) => edit("color", color)}
          />
        </Part>
      </div>
    </FloatingWindow>
  );
}

function Part({ name, children }: { readonly name: string; readonly children: ReactNode }) {
  return (
    <section aria-label={usePartName(name)}>
      <h3>{name}</h3>
      {children}
    </section>
  );
}

function focusOn(button: HTMLButtonElement | null) {
  button?.focus();
}
