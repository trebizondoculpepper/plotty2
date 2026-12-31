import { useId, useState } from "react";
import { ILLUSTRATORS } from "../illustrators.ts";
import { illustrationRequest, type IllustrationRequest } from "../model/illustration.ts";
import type { Story } from "../model/story.ts";
import { Dialog } from "./Dialog.tsx";
import styles from "./Illustrate.module.css";

interface IllustrateProps {
  readonly story: Story;
  /** The id of a scene, a tag or an idea. */
  readonly of: string;
}

/** The button that shows what would be asked for a picture. There is none without a service. */
export function Illustrate({ story, of }: IllustrateProps) {
  const [isOpen, setIsOpen] = useState(false);
  if (ILLUSTRATORS.length === 0) return null;
  const request = isOpen ? illustrationRequest(story, of) : null;
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Preview an illustration…
      </button>
      {request && <Preview request={request} onClose={() => setIsOpen(false)} />}
    </>
  );
}

interface PreviewProps {
  readonly request: IllustrationRequest;
  readonly onClose: () => void;
}

/** What it says is only in this window. It reaches neither the story nor a service. */
function Preview({ request, onClose }: PreviewProps) {
  const [prompt, setPrompt] = useState(request.prompt);
  const [chosen, setChosen] = useState(ILLUSTRATORS[0]);
  const about = useId();
  const isChanged = prompt !== request.prompt;
  return (
    <Dialog
      title={`Illustration of ${request.name}`}
      onClose={onClose}
      holdsWork={isChanged}
      buttons={
        <>
          <button
            type="button"
            aria-disabled={!isChanged}
            onClick={() => setPrompt(request.prompt)}
          >
            Start again from the description
          </button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
        </>
      }
    >
      <div className={styles.parts}>
        <p id={about}>
          This is all that would be sent. You can change it here, and your story stays as it is.
          Nothing has been sent.
        </p>
        {!request.isDescribed && <p>There is no description yet, so it says only what it is.</p>}
        <label className={styles.part}>
          Text to send
          <textarea
            data-focus-first
            rows={8}
            aria-describedby={about}
            value={prompt}
            onChange={({ target }) => setPrompt(target.value)}
          />
        </label>
        <label className={styles.part}>
          Sent to
          <select
            value={chosen.id}
            onChange={({ target }) =>
              setChosen(ILLUSTRATORS.find(({ id }) => id === target.value) ?? chosen)
            }
          >
            {ILLUSTRATORS.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <output>
          {chosen.charge === null
            ? "Your provider may charge you for this."
            : `${chosen.name} charges ${chosen.charge}.`}
        </output>
      </div>
    </Dialog>
  );
}
