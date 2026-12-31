import { useEffect, useId, useRef, useState } from "react";
import { ILLUSTRATORS } from "../illustrators.ts";
import {
  illustrationRequest,
  includedAtFirst,
  toSend,
  type IllustrationRequest,
  type Included,
  type Seen,
} from "../model/illustration.ts";
import { addPicture, pictureName } from "../model/pictures.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";
import { Dialog } from "./Dialog.tsx";
import { fitImage } from "./fitImage.ts";
import styles from "./Illustrate.module.css";
import { ReviewPicture } from "./ReviewPicture.tsx";
import { useSaid } from "./useSaid.ts";
import { count } from "./words.ts";

interface IllustrateProps extends Pick<ViewProps, "story" | "change"> {
  /** The id of a scene, a tag or an idea. */
  readonly of: string;
}

/** A picture that was made, and what it was made from. */
interface Result {
  readonly source: string;
  readonly image: string;
}

/** The button that shows what would be asked for a picture. There is none without a service. */
export function Illustrate({ story, change, of }: IllustrateProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [said, setSaid] = useSaid();
  if (ILLUSTRATORS.length === 0) return null;
  const request = isOpen ? illustrationRequest(story, of) : null;
  const close = () => {
    setIsOpen(false);
    setResult(null);
  };
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Preview an illustration…
      </button>
      {request && !result && <Preview request={request} onClose={close} onResult={setResult} />}
      {request && result && (
        <ReviewPicture
          name={request.name}
          {...result}
          onKeep={(shows) => {
            const edit = attempt(story, change, (now) => addPicture(now, of, { ...result, shows }));
            setSaid(edit.ok ? `The picture is kept with ${request.name}.` : "It can’t be kept.");
            close();
          }}
          onDiscard={() => {
            setSaid("The picture is discarded.");
            close();
          }}
        />
      )}
      <output>{said}</output>
    </>
  );
}

interface PreviewProps {
  readonly request: IllustrationRequest;
  readonly onClose: () => void;
  readonly onResult: (result: Result) => void;
}

/** What it says is only in this window. It reaches neither the story nor a service. */
function Preview({ request, onClose, onResult }: PreviewProps) {
  const [prompt, setPrompt] = useState(request.prompt);
  const [chosen, setChosen] = useState(ILLUSTRATORS[0]);
  const about = useId();
  const [first] = useState(() => includedAtFirst(request.seen));
  const [included, setIncluded] = useState(first);
  const isChanged = prompt !== request.prompt || included !== first;
  const { text, pictures } = toSend(prompt, request, included);
  const [problem, setProblem] = useState("");
  const [isMaking, setIsMaking] = useState(false);
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  async function showSample() {
    if (isMaking) return;
    setIsMaking(true);
    setProblem("");
    const image = await chosen
      .sample()
      .then(fitImage)
      .catch(() => null);
    // One that comes after "Cancel" isn't wanted any more.
    if (!isOpen.current) return;
    setIsMaking(false);
    if (image !== null) onResult({ source: text, image });
    else
      setProblem(
        "The result can’t be read as a picture. Nothing is kept, and your text is still here.",
      );
  }

  /** Changes what is sent about one of them, or leaves it out with null. */
  function include(id: string, next: Included | null) {
    setIncluded([...included.filter((each) => each.id !== id), ...(next ? [next] : [])]);
  }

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
            onClick={() => {
              setPrompt(request.prompt);
              setIncluded(first);
            }}
          >
            Start again from the description
          </button>
          <button type="button" aria-disabled={isMaking} onClick={() => void showSample()}>
            Show a sample result
          </button>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
        </>
      }
    >
      <div className={styles.parts}>
        <p id={about}>
          {request.seen.length > 0
            ? "Only this and what you tick below would be sent."
            : "This is all that would be sent."}{" "}
          You can change it here, and your story stays as it is. Nothing has been sent.
        </p>
        {!request.isDescribed && included.length === 0 && (
          <p>There is no description yet, so it says only what it is.</p>
        )}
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
        {request.seen.length > 0 && (
          <fieldset className={styles.seen}>
            <legend>Who and what is in it</legend>
            {request.seen.map((each) => (
              <SeenChoice
                key={each.id}
                seen={each}
                chosen={included.find(({ id }) => id === each.id) ?? null}
                onChoose={(next) => include(each.id, next)}
              />
            ))}
          </fieldset>
        )}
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
        {request.seen.length > 0 && (
          <output>
            {pictures.length === 0
              ? "It would send words and no picture."
              : `It would send words and ${count(pictures.length, "picture")}.`}
          </output>
        )}
        <output>
          {chosen.charge === null
            ? "Your provider may charge you for this."
            : `${chosen.name} charges ${chosen.charge}.`}
        </output>
        <p role="alert">{problem}</p>
      </div>
    </Dialog>
  );
}

interface SeenChoiceProps {
  readonly seen: Seen;
  /** What would be sent about it, or null for nothing. */
  readonly chosen: Included | null;
  readonly onChoose: (next: Included | null) => void;
}

/** Whether a character, a place or a thing goes along, in which words and with which pictures. */
function SeenChoice({ seen, chosen, onChoose }: SeenChoiceProps) {
  const { id, name, pictures } = seen;
  return (
    <div className={styles.one}>
      <label className={styles.tick}>
        <input
          type="checkbox"
          checked={chosen !== null}
          onChange={() => onChoose(chosen ? null : { id, words: seen.words, pictures: [] })}
        />
        {name}
      </label>
      {chosen && (
        <>
          <textarea
            aria-label={`Words about ${name}`}
            rows={3}
            value={chosen.words}
            onChange={({ target }) => onChoose({ ...chosen, words: target.value })}
          />
          {pictures.length > 0 && (
            <fieldset aria-label={`Pictures of ${name} to send`} className={styles.pictures}>
              {pictures.map((picture, i) => {
                const isSent = chosen.pictures.includes(picture.id);
                const others = chosen.pictures.filter((each) => each !== picture.id);
                return (
                  <label key={picture.id} className={styles.picture} title={picture.source}>
                    <input
                      type="checkbox"
                      checked={isSent}
                      onChange={() =>
                        onChoose({ ...chosen, pictures: isSent ? others : [...others, picture.id] })
                      }
                    />
                    {/* The name beside it tells it from the others. */}
                    <img src={picture.image} alt="" />
                    <span>{pictureName(picture, i)}</span>
                  </label>
                );
              })}
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
