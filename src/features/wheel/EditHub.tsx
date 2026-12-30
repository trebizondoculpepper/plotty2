import { useId, useState } from "react";
import { editHub, FIRST_HUB, type Circle, type HubWords } from "../../model/hub.ts";
import { Dialog } from "../../ui/Dialog.tsx";
import { Said } from "../../ui/Said.tsx";
import { useSaid } from "../../ui/useSaid.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Wheel.module.css";

interface Group {
  readonly circle: Circle;
  readonly name: string;
  /** The place of each word that is shown, and its index. Opposites stand side by side. */
  readonly places: readonly (readonly [string, number])[];
}

const GROUPS: readonly Group[] = [
  {
    circle: "inner",
    name: "Journey / Inner circle",
    places: FIRST_HUB.inner.map((_, i) => [`Stage ${i + 1}`, i] as const),
  },
  {
    circle: "middle",
    name: "Middle circle / Corners",
    places: [
      ["Top right", 0],
      ["Bottom right", 1],
      ["Top left", 3],
      ["Bottom left", 2],
    ],
  },
  {
    circle: "outer",
    name: "Outer circle / Axes",
    places: [
      ["Top", 0],
      ["Bottom", 2],
      ["Right", 1],
      ["Left", 3],
    ],
  },
];

/** The button that opens the words of the hub, and their window. */
export function EditHub({ story, change }: Pick<ViewProps, "story" | "change">) {
  const [isOpen, setIsOpen] = useState(false);
  const [said, setSaid] = useSaid();
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Hub
      </button>
      <Said>{said}</Said>
      {isOpen && (
        <HubDialog
          words={story.hub}
          onSave={(hub) => {
            change((now) => editHub(now, hub));
            setSaid("The words in the hub are saved.");
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

interface HubDialogProps {
  readonly words: HubWords;
  readonly onSave: (words: HubWords) => void;
  readonly onClose: () => void;
}

function HubDialog({ words, onSave, onClose }: HubDialogProps) {
  const [draft, setDraft] = useState(words);
  const form = useId();
  return (
    <Dialog
      title="Words in the hub"
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={() => setDraft(FIRST_HUB)}>
            Reset to default
          </button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Save
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.circles}
        onSubmit={(event) => {
          event.preventDefault();
          onSave(draft);
          onClose();
        }}
      >
        {GROUPS.map(({ circle, name, places }) => (
          <fieldset key={circle}>
            <legend>{name}</legend>
            {circle === "inner" && (
              <p>
                Once you change one of these words, they show in the wheel while story structure
                guidance is off.
              </p>
            )}
            <label className={styles.hide}>
              <input
                type="checkbox"
                checked={draft.hidden.includes(circle)}
                onChange={({ target }) =>
                  setDraft({
                    ...draft,
                    hidden: target.checked
                      ? [...draft.hidden, circle]
                      : draft.hidden.filter((other) => other !== circle),
                  })
                }
              />
              Hide this circle
            </label>
            {places.map(([place, i]) => (
              <label key={place}>
                {place}
                <input
                  type="text"
                  autoComplete="off"
                  value={draft[circle][i]}
                  onChange={({ target }) =>
                    setDraft({ ...draft, [circle]: draft[circle].with(i, target.value) })
                  }
                />
              </label>
            ))}
          </fieldset>
        ))}
      </form>
    </Dialog>
  );
}
