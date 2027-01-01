import { useId, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { chapterHeading } from "../model/chapters.ts";
import { firstUnit, goalOf } from "../model/goal.ts";
import type { Chapter, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import {
  DRAFT_FIELDS,
  drafted,
  isChanged as hasChanged,
  isOvertaken,
  type ChapterDraft,
  type Editable,
} from "../state/inspectors.ts";
import { LABELS } from "../theme/palettes.ts";
import { usePartName } from "../ui/partName.ts";
import { LinkedIdeas } from "./LinkedIdeas.tsx";
import { saveDrafts } from "./saveDrafts.ts";
import { chapterTitle } from "../model/titles.ts";
import { Palette } from "../ui/Palette.tsx";
import { TargetField } from "../ui/TargetField.tsx";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import { standOf, viewName } from "./inspectorPlaces.ts";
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
  /** Another Inspector holds the same changes, so closing this one loses nothing. */
  readonly isShared: boolean;
  /** The chapter that was selected meanwhile, which this goes to once nothing here is unsaved. */
  readonly awaited: Chapter | null;
  /** What asks for its linked ideas to be open and in sight. */
  readonly wantedIdeas: { readonly id: string } | null;
  readonly onInspectIdea: (id: string) => void;
  /** The changes were saved, or given up with "Cancel". */
  readonly onDone: () => void;
  readonly onClose: () => void;
}

const LIMITS = { min: { width: 320, height: 240 }, max: { width: 1000, height: 1000 } };
const WORDS = { title: "title", color: "colour", goal: "target" };

/** The title, the target, the colour and the linked ideas of a chapter. All but the last change once they are saved. */
export function ChapterInspector(props: ChapterInspectorProps) {
  const { story, change, chapter, place, focusCount, draft, onDraft } = props;
  const { awaited, onDone, onClose } = props;
  const form = useId();
  const area = useRef<HTMLDivElement>(null);
  /** The chapter whose changes it asks about. */
  const [asked, setAsked] = useState<string | null>(null);
  const back = useRef<HTMLElement>(null);
  const isChanged = hasChanged(draft, chapter);
  const ownForm = useRef<HTMLFormElement>(null);
  /** A target was refused, and the author may not have seen that yet. */
  const isRefused = useRef(false);
  const isAsking = asked === chapter.id && isChanged && !props.isShared;
  // What it asked about is gone, or this has gone to another chapter.
  if (asked !== null && !isAsking) setAsked(null);
  const overtaken = DRAFT_FIELDS.filter((field) => isOvertaken(draft, chapter, field));
  const { one, One } = divisionOf(story);

  function keepEditing() {
    flushSync(() => setAsked(null));
    back.current?.focus();
  }

  function edit<Field extends keyof ChapterDraft>(field: Field, to: Editable[Field]) {
    onDraft(drafted(draft, chapter, field, to));
  }

  /** What is in the chapter now, in place of what was changed here. */
  function takeNewer(field: keyof ChapterDraft) {
    const { [field]: _, ...others } = draft;
    onDraft(others);
  }

  function save() {
    // A click on "Save" right after the number would close the window over the message.
    const isNews = isRefused.current;
    isRefused.current = false;
    // Escape or another unit can have taken the message away since.
    const wrong = area.current?.querySelector<HTMLElement>('input[aria-invalid="true"]');
    if (isNews && wrong) return wrong.focus();
    if (isChanged) saveDrafts(story, change, [{ id: chapter.id, draft }]);
    onDone();
  }

  function askOrClose() {
    if (!isChanged || props.isShared) return onClose();
    if (!isAsking && document.activeElement instanceof HTMLElement) {
      back.current = document.activeElement;
    }
    setAsked(chapter.id);
    // The question stands below what is collapsed.
    if (place.isCollapsed) place.onCollapse();
  }

  const about = chapterHeading(story, chapter);
  /** With another chapter open, its buttons say which one they are of. */
  const named = (words: string) =>
    place.isOneOfSeveral ? `${words}: ${viewName(about, place)}` : undefined;

  return (
    <FloatingWindow
      label={`${One} Inspector`}
      title={about}
      about={about}
      {...standOf("chapter")}
      limits={LIMITS}
      inspector={place}
      focusCount={focusCount}
      onClose={askOrClose}
      onEscape={isAsking && !place.isCollapsed ? keepEditing : askOrClose}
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
          ref={ownForm}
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
          <TargetField
            key={chapter.id}
            goal={draft.goal ? draft.goal.to : goalOf(chapter)}
            firstUnit={firstUnit(story)}
            onSave={(goal) => {
              isRefused.current = false;
              edit("goal", goal);
            }}
            onRefuse={() => (isRefused.current = true)}
            onEnter={() => {
              // What was typed has to be in the draft by then.
              flushSync(() => {});
              ownForm.current?.requestSubmit();
            }}
          />
        </form>
        <div role="alert" className={styles.overtaken}>
          {overtaken.map((field) => (
            <p key={field}>
              The {WORDS[field]} of this {one} changed somewhere else meanwhile. Saving puts yours
              in its place.{" "}
              <button
                type="button"
                onClick={() => {
                  takeNewer(field);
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
        <LinkedIdeas
          key={chapter.id}
          story={story}
          change={change}
          link={{ kind: "chapter", id: chapter.id }}
          name={chapterTitle(chapter, story)}
          wanted={props.wantedIdeas}
          onInspect={props.onInspectIdea}
        />
        <Part name="Colour">
          <Palette
            none="No colour"
            table={LABELS}
            label="Labels"
            color={draft.color ? draft.color.to : chapter.color}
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
