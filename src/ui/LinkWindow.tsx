import { useId, useState } from "react";
import { linkable, linkBetween, type Pair } from "../model/ideaLinks.ts";
import type { Story } from "../model/story.ts";
import { ConfirmButton } from "./ConfirmButton.tsx";
import { Dialog } from "./Dialog.tsx";
import styles from "./IdeaForm.module.css";

/** What the window for links is open for. */
export type Linking =
  /** A new idea, or another one on the board, for the idea with this id. */
  | { readonly kind: "new" | "to"; readonly id: string }
  /** The link between two ideas. */
  | { readonly kind: "link"; readonly between: Pair };

interface LinkWindowProps {
  readonly names: ReadonlyMap<string, string>;
  readonly story: Story;
  readonly linking: Linking;
  readonly onNew: (id: string, text: string, label: string) => void;
  readonly onLink: (between: Pair, label: string) => void;
  readonly onLabel: (between: Pair, label: string) => void;
  readonly onDelete: (between: Pair) => void;
  readonly onClose: () => void;
}

const TITLES = { new: "New linked idea", to: "Link to another idea", link: "Link" } as const;

/** Makes a link, or changes one. */
export function LinkWindow(props: LinkWindowProps) {
  const { story, names, linking, onNew, onLink, onLabel, onDelete, onClose } = props;
  const { kind } = linking;
  const [text, setText] = useState("");
  const [other, setOther] = useState("");
  const [label, setLabel] = useState(
    kind === "link" ? (linkBetween(story, linking.between)?.label ?? "") : "",
  );
  const form = useId();
  const ids = kind === "link" ? linking.between : [linking.id];
  const ideas = ids.flatMap((id) => story.ideas.find((idea) => idea.id === id) ?? []);

  function submit() {
    if (kind === "link") onLabel(linking.between, label);
    else if (kind === "to") onLink([linking.id, other], label);
    else if (text.trim() !== "") onNew(linking.id, text, label);
  }

  return (
    <Dialog
      title={TITLES[kind]}
      onClose={onClose}
      buttons={
        <>
          {kind === "link" && (
            <ConfirmButton
              label="Delete link"
              question="Sure?"
              asks="Delete this link? The ideas stay."
              onConfirm={() => onDelete(linking.between)}
            />
          )}
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            {kind === "new" ? "Add" : kind === "to" ? "Link" : "Save"}
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <ul aria-label="Linked ideas">
          {ideas.map((idea) => (
            <li key={idea.id}>{names.get(idea.id)}</li>
          ))}
        </ul>
        {kind === "new" && (
          <label>
            New idea
            <input
              data-focus-first
              type="text"
              required
              autoComplete="off"
              value={text}
              onChange={({ target }) => setText(target.value)}
            />
          </label>
        )}
        {kind === "to" && (
          <label>
            Link to
            <select
              data-focus-first
              required
              value={other}
              onChange={({ target }) => setOther(target.value)}
            >
              <option value="">Choose an idea…</option>
              {linkable(story, linking.id).map((idea) => (
                <option key={idea.id} value={idea.id}>
                  {names.get(idea.id)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Words on the line, if you like
          <input
            data-focus-first={kind === "link" ? true : undefined}
            type="text"
            autoComplete="off"
            placeholder="such as creates"
            value={label}
            onChange={({ target }) => setLabel(target.value)}
          />
        </label>
      </form>
    </Dialog>
  );
}
