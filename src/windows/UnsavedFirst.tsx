import type { Story } from "../model/story.ts";
import type { Inspector } from "../state/inspectors.ts";
import type { Wanted } from "../state/singleInspector.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { inspectorNames } from "./inspectorNames.ts";

interface UnsavedFirstProps {
  readonly story: Story;
  /** The one with changes. */
  readonly one: Inspector;
  readonly wanted: Wanted;
  readonly isOvertaken: boolean;
  readonly onKeep: () => void;
  readonly onDiscard: () => void;
  readonly onSave: () => void;
}

/** Asks what becomes of changes, when the only Inspector is to show something else. */
export function UnsavedFirst(props: UnsavedFirstProps) {
  const { story, one, wanted, isOvertaken, onKeep, onDiscard, onSave } = props;
  const [changed, next] = inspectorNames(story, [one, wanted]);
  return (
    <Dialog
      title="Some changes aren’t saved"
      onClose={onKeep}
      holdsWork
      buttons={
        <>
          <button type="button" data-focus-first onClick={onKeep}>
            Keep editing
          </button>
          <button type="button" onClick={onDiscard}>
            Discard changes
          </button>
          <button type="button" onClick={onSave}>
            Save changes
          </button>
        </>
      }
    >
      <p>
        Only one Inspector can be open, and it has changes to “{changed}”. What should happen to
        them before it shows “{next}”?
      </p>
      {isOvertaken && (
        <p>Some of it changed somewhere else meanwhile. Saving puts yours in its place.</p>
      )}
    </Dialog>
  );
}
