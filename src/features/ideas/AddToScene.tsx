import { useId, useState } from "react";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Idea, Scene, Story } from "../../model/story.ts";
import { chapterTitle, ideaWords } from "../../model/titles.ts";
import { Dialog } from "../../ui/Dialog.tsx";
import { distinctTitles, scenePlaces } from "../../ui/sceneMoves.ts";
import styles from "./Ideas.module.css";

interface AddToSceneProps {
  readonly story: Story;
  readonly idea: Idea;
  readonly onAdd: (scene: string) => void;
  readonly onClose: () => void;
}

/** Asks for the scene that gets the words of an idea. */
export function AddToScene({ story, idea, onAdd, onClose }: AddToSceneProps) {
  const [scene, setScene] = useState("");
  const form = useId();
  const scenes = storyOrder(story);
  const titles = distinctTitles(scenes, scenePlaces(story));
  const options = (chapter: string | null) =>
    scenes
      .filter((each) => each.chapter === chapter)
      .map((each: Scene) => (
        <option key={each.id} value={each.id}>
          {titles.get(each.id)}
        </option>
      ));
  return (
    <Dialog
      title="Add to a scene"
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Add
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.adding}
        onSubmit={(event) => {
          event.preventDefault();
          onAdd(scene);
        }}
      >
        <p>{ideaWords(idea)}</p>
        <label>
          Scene
          <select
            data-focus-first
            required
            value={scene}
            onChange={({ target }) => setScene(target.value)}
          >
            <option value="">Choose a scene…</option>
            {scenes.some(({ chapter }) => chapter === null) && (
              <optgroup label="Unplaced scenes">{options(null)}</optgroup>
            )}
            {story.chapters
              .filter(({ id }) => scenes.some(({ chapter }) => chapter === id))
              .map((chapter) => (
                <optgroup key={chapter.id} label={chapterTitle(chapter, story)}>
                  {options(chapter.id)}
                </optgroup>
              ))}
          </select>
        </label>
      </form>
    </Dialog>
  );
}
