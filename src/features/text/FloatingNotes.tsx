import type { Scene } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { FloatingWindow } from "../../windows/FloatingWindow.tsx";
import styles from "./FloatingNotes.module.css";

interface FloatingNotesProps {
  /** Those with notes that show, in story order. */
  readonly scenes: readonly Scene[];
  readonly onReturn: () => void;
}

const SIZE = { width: 340, height: 460 };
const LIMITS = { min: { width: 260, height: 200 }, max: { width: 720, height: 1200 } };
/** From the right edge of the window and its top, in pixels. */
const EDGE = 24;
const TOP = 212;

/** All notes in the margin as one list over the page. Each scene puts its own in here. */
export function FloatingNotes({ scenes, onReturn }: FloatingNotesProps) {
  return (
    <FloatingWindow
      label="Margin notes"
      title="MARGIN NOTES"
      name="margin-notes"
      start={{ x: window.innerWidth - SIZE.width - EDGE, y: TOP, ...SIZE }}
      limits={LIMITS}
      focusCount={1}
      onClose={onReturn}
    >
      <div className={styles.list}>
        <button type="button" onClick={onReturn}>
          Return to margin
        </button>
        {scenes.map((scene) => (
          <section key={scene.id}>
            <h3>{sceneTitle(scene)}</h3>
            <div data-notes-of={scene.id} />
          </section>
        ))}
      </div>
    </FloatingWindow>
  );
}
