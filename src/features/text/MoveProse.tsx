import { useId, useState } from "react";
import type { SelectedProse } from "../../editor/selectedProse.ts";
import { moveProse, type Prose, type ProsePlace } from "../../model/moveProse.ts";
import { ideaOfPassage } from "../../model/passages.ts";
import { placedIn } from "../../model/placement.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Scene, Story } from "../../model/story.ts";
import { ChapterSelect } from "../../ui/ChapterSelect.tsx";
import { Dialog } from "../../ui/Dialog.tsx";
import { distinctTitles, scenePlaces } from "../../ui/sceneMoves.ts";
import { count } from "../../ui/words.ts";
import { divisionOf } from "../../model/storyKind.ts";
import styles from "./MoveProse.module.css";

interface MoveProseProps {
  readonly story: Story;
  readonly scene: Scene;
  readonly chosen: SelectedProse;
  /** Also gets what to say about it, such as "5 words moved to the end of “The search”." */
  readonly onMove: (prose: Prose, to: ProsePlace, said: string) => void;
  readonly onClose: () => void;
}

/** Asks where the selected words of a scene should go, or says why they can't go anywhere. */
export function MoveProse({ story, scene, chosen, onMove, onClose }: MoveProseProps) {
  if ("prose" in chosen) return <Places {...{ story, scene, onMove, onClose }} {...chosen} />;
  return (
    <Dialog
      title="These words can’t be moved"
      onClose={onClose}
      buttons={
        <button type="button" onClick={onClose}>
          Close
        </button>
      }
    >
      <p>
        The selection cuts through the passage of {noteWords(story, chosen.cutsThrough)}. Select all
        of its words, or none of them.
      </p>
    </Dialog>
  );
}

interface PlacesProps extends Omit<MoveProseProps, "chosen"> {
  readonly prose: Prose;
  readonly words: number;
}

/** One of the places, or null where there is none, with the reason. */
interface Choice {
  readonly name: string;
  readonly to: ProsePlace | null;
  readonly why?: string;
}

/** Stands for the lists of chapters and scenes. */
const ANOTHER = "another";

function Places({ story, scene, prose, words, onMove, onClose }: PlacesProps) {
  const form = useId();
  const order = storyOrder(story);
  const titles = distinctTitles(order, scenePlaces(story));
  const titleOf = (id: string) => `“${titles.get(id)}”`;
  const placed = order.filter(placedIn(story));
  const at = placed.findIndex(({ id }) => id === scene.id);
  const [before, after] = [at > 0 ? placed[at - 1] : undefined, placed[at + 1]];
  const others = order.filter(({ id }) => id !== scene.id);

  const choices: readonly Choice[] = [
    { name: "The start of this scene", to: { scene: scene.id, at: "start" } },
    { name: "The end of this scene", to: { scene: scene.id, at: "end" } },
    before
      ? {
          name: `The end of the previous scene, ${titleOf(before.id)}`,
          to: { scene: before.id, at: "end" },
        }
      : { name: "The end of the previous scene", to: null, why: "This is the first scene" },
    after
      ? {
          name: `The start of the next scene, ${titleOf(after.id)}`,
          to: { scene: after.id, at: "start" },
        }
      : { name: "The start of the next scene", to: null, why: "This is the last scene" },
    { name: "A new scene after this one", to: { newScene: "after" } },
    { name: "A new unplaced scene", to: { newScene: "unplaced" } },
    { name: "A new note on this scene, in the Jotter", to: "jotter" },
  ];
  /** Why the words can't go there, or null when they can. */
  function whyNot({ to, why }: Choice): string | null {
    if (to === null) return why ?? null;
    const tried = moveProse(story, scene.id, prose, to);
    if (tried.ok) return null;
    if (tried.problem === "there already") return "They are there already";
    if (tried.problem === "notes")
      return `It can’t hold ${prose.notes.length === 1 ? noteWords(story, prose.notes[0]) : count(prose.notes.length, "note")} on these words. A new unplaced scene can`;
    return "The text has changed";
  }

  const [chosen, setChosen] = useState(
    () => choices.find((choice) => whyNot(choice) === null)?.name ?? ANOTHER,
  );
  const [chapter, setChapter] = useState(
    () => (others.find((each) => each.chapter === scene.chapter) ?? others.at(0))?.chapter ?? null,
  );
  const inChapter = others.filter((each) => each.chapter === chapter);
  const [wanted, setWanted] = useState("");
  const other = inChapter.find(({ id }) => id === wanted) ?? inChapter.at(0);
  const [end, setEnd] = useState<"start" | "end">("end");

  const to: ProsePlace | null =
    chosen === ANOTHER
      ? other
        ? { scene: other.id, at: end }
        : null
      : (choices.find(({ name }) => name === chosen)?.to ?? null);

  function wordsFor(place: ProsePlace): string {
    if (place === "jotter") return `a new note on ${titleOf(scene.id)} in the Jotter`;
    if ("scene" in place) return `the ${place.at} of ${titleOf(place.scene)}`;
    return place.newScene === "after"
      ? `a new scene after ${titleOf(scene.id)}`
      : "a new unplaced scene";
  }

  const radio = (value: string) => ({
    type: "radio" as const,
    name: `${form}-place`,
    checked: chosen === value,
    "data-focus-first": chosen === value || undefined,
    onChange: () => setChosen(value),
  });
  const what = count(words, "word");
  return (
    <Dialog
      title={`Move ${what}`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form} disabled={to === null}>
            Move
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (to) onMove(prose, to, `${what} moved to ${wordsFor(to)}. Undo brings them back.`);
        }}
      >
        <fieldset className={styles.places}>
          <legend>Move to</legend>
          {choices.map((choice) => {
            const why = whyNot(choice);
            return (
              <label key={choice.name}>
                <input {...radio(choice.name)} disabled={why !== null} />
                <span>
                  {choice.name}
                  {why !== null && <small> · {why}</small>}
                </span>
              </label>
            );
          })}
          <label>
            <input {...radio(ANOTHER)} disabled={others.length === 0} />
            <span>
              Another scene
              {others.length === 0 && <small> · There is no other scene</small>}
            </span>
          </label>
        </fieldset>
        {chosen === ANOTHER && (
          <div className={styles.other}>
            <label>
              {divisionOf(story).One}
              <ChapterSelect
                story={story}
                value={chapter}
                onChange={(next) => {
                  setChapter(next);
                  setWanted("");
                }}
              />
            </label>
            <label>
              Scene
              <select
                value={other?.id ?? ""}
                disabled={!other}
                onChange={({ target }) => setWanted(target.value)}
              >
                {!other && <option value="">No other scene here</option>}
                {inChapter.map(({ id }) => (
                  <option key={id} value={id}>
                    {titles.get(id)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Position
              <select
                value={end}
                onChange={({ target }) => setEnd(target.value === "start" ? "start" : "end")}
              >
                <option value="start">At the start of its text</option>
                <option value="end">At the end of its text</option>
              </select>
            </label>
          </div>
        )}
      </form>
    </Dialog>
  );
}

/** Names a note by its passage. One that is resolved doesn’t show in the text. */
function noteWords({ ideas }: Pick<Story, "ideas">, id: string): string {
  const idea = ideaOfPassage(ideas, id);
  const passage = idea?.passages.find((each) => each.id === id);
  const kind = idea?.where === "retired" ? "the resolved note" : "the note";
  return `${kind} on “${passage?.words ?? ""}”`;
}
