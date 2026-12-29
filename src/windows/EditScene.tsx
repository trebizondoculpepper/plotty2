import { useState } from "react";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import { countWords } from "../model/richText.ts";
import { moveScenes, stepScenes } from "../model/sceneOrder.ts";
import { deleteScenes, editScene, type Scene, type SceneWords } from "../model/story.ts";
import { chapterTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { useSwitch } from "../state/useSwitch.ts";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import type { ViewProps } from "../view.ts";
import styles from "./EditScene.module.css";
import { FloatingWindow } from "./FloatingWindow.tsx";
import { SceneTags } from "./SceneTags.tsx";

interface EditSceneProps extends Pick<ViewProps, "story" | "change" | "current"> {
  readonly focusCount: number;
  readonly onClose: () => void;
  readonly onDeleted: () => void;
}

const START = { x: 24, y: 240, width: 560, height: 480 };
const LIMITS = { min: { width: 320, height: 160 }, max: { width: 1000, height: 1000 } };

/** The window for working on the scene that was last clicked. */
export function EditScene({
  story,
  change,
  current,
  focusCount,
  onClose,
  onDeleted,
}: EditSceneProps) {
  const scene = story.scenes.find(({ id }) => id === current);
  const chapter = story.chapters.findIndex(({ id }) => id === scene?.chapter);
  const title = chapter < 0 ? "UNPLACED" : `SCENE / CH ${chapter + 1}`;
  return (
    <FloatingWindow
      label="Edit scene"
      title={scene ? title : "SCENE"}
      name="edit-scene"
      start={START}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={onClose}
    >
      {scene ? (
        <SceneFields
          key={scene.id}
          story={story}
          change={change}
          scene={scene}
          onDeleted={onDeleted}
        />
      ) : (
        <p>Click a scene to edit it here. The panel follows the scene you click.</p>
      )}
    </FloatingWindow>
  );
}

interface SceneFieldsProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
  readonly onDeleted: () => void;
}

function SceneFields({ story, change, scene, onDeleted }: SceneFieldsProps) {
  const { id, title, chapter, prompt, precis, text } = scene;
  const keep = (words: Partial<SceneWords>) =>
    attempt(story, change, (now) => editScene(now, id, words));
  const ideas = story.ideas.filter(({ became }) => became.some((link) => link.id === id));
  return (
    <div className={styles.fields}>
      <label className={styles.title}>
        Title
        <input
          data-first
          type="text"
          autoComplete="off"
          value={title}
          onChange={({ target }) => keep({ title: target.value })}
        />
      </label>
      <div className={styles.row}>
        <label>
          Chapter{" "}
          <select
            value={chapter ?? ""}
            onChange={({ target }) =>
              attempt(story, change, (now) =>
                moveScenes(now, [id], { endOf: target.value === "" ? null : target.value }),
              )
            }
          >
            <option value="">Unplaced</option>
            {story.chapters.map((each, i) => (
              <option key={each.id} value={each.id}>
                {i + 1}. {chapterTitle(each)}
              </option>
            ))}
          </select>
        </label>
        {chapter !== null &&
          (["earlier", "later"] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              aria-label={`Move one place ${direction}`}
              title={`Move one place ${direction}`}
              aria-disabled={stepScenes(story, [id], direction) === story}
              onClick={() => change((now) => stepScenes(now, [id], direction))}
            >
              <span aria-hidden="true">{direction === "earlier" ? "↑" : "↓"}</span>
            </button>
          ))}
        <ConfirmButton
          label="Delete"
          name="Delete this scene"
          question="Delete scene?"
          onConfirm={() => {
            attempt(story, change, (now) => deleteScenes(now, [id]));
            onDeleted();
          }}
        />
      </div>

      <SceneTags story={story} change={change} scene={scene} />

      <div className={`${styles.part} ${styles.precis}`}>
        <h3>Précis</h3>
        <RichTextEditor
          label="Précis"
          size="note"
          placeholder={prompt.trim() === "" ? "What happens in this scene?" : prompt}
          value={precis}
          onChange={(value) => keep({ precis: value })}
        />
      </div>
      <MainText text={text} onChange={(value) => keep({ text: value })} />

      {ideas.length > 0 && (
        <section aria-label="From idea" className={styles.part}>
          <h3>From idea:</h3>
          <ul>
            {ideas.map((idea) => (
              <li key={idea.id}>{idea.text}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

interface MainTextProps {
  readonly text: string;
  readonly onChange: (text: string) => void;
}

/** The whole text of the scene, which an author may never write here. */
function MainText({ text, onChange }: MainTextProps) {
  const [unfolded, turn] = useSwitch("main-text", true);
  // It never folds by itself while the author writes, whether the first word or the last one goes.
  const [open, setOpen] = useState(text !== "" && unfolded);
  const words = countWords(text);
  return (
    <div className={styles.part}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          className={styles.fold}
          onClick={() => {
            setOpen(!open);
            if (text !== "" && unfolded === open) turn();
          }}
        >
          <span aria-hidden="true">{open ? "▾" : "▸"}</span> Main text
          {words > 0 && ` — ${words} ${words === 1 ? "word" : "words"}`}
        </button>
      </h3>
      {!open && text === "" && <p className={styles.quiet}>Write the main text, if you like</p>}
      {open && (
        <RichTextEditor
          label="Main text"
          size="page"
          placeholder="Write or paste this scene's text here..."
          value={text}
          onChange={onChange}
        />
      )}
    </div>
  );
}
