import { useId, useMemo, useRef, useState } from "react";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import { toPlainText } from "../model/richText.ts";
import type { IdeaType } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { IDEA_TYPE_IDS } from "../model/tagTypes.ts";
import type { ViewProps } from "../view.ts";
import { ChooseLink } from "./ChooseLink.tsx";
import { Dialog } from "./Dialog.tsx";
import { focusBeside } from "./focusBeside.ts";
import { relate } from "./ideaActions.ts";
import { linkThings } from "./linkThings.ts";
import styles from "./NewRelationship.module.css";
import { Said } from "./Said.tsx";
import { TypeChoice } from "./TypeChoice.tsx";
import { useSaid } from "./useSaid.ts";
import { count, listed } from "./words.ts";

interface NewRelationshipProps extends Pick<ViewProps, "story" | "change"> {
  /** The scenes or chapters that are selected. */
  readonly ids: readonly string[];
  readonly onSaid: (words: string) => void;
  readonly onClose: () => void;
}

/** Writes down how several scenes and chapters are connected. It is one idea that is linked to all of them, and nothing is made before "Save". */
export function NewRelationship({ story, change, ids, onSaid, onClose }: NewRelationshipProps) {
  const form = useId();
  const hint = useId();
  const problem = useId();
  const [words, setWords] = useState("");
  const [type, setType] = useState<IdeaType>("relationship");
  const [added, setAdded] = useState<readonly string[]>([]);
  const [isChoosing, setIsChoosing] = useState(false);
  const [isRefused, setIsRefused] = useState(false);
  const [said, setSaid] = useSaid();
  const field = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const { one, many } = divisionOf(story);
  // A connection is between parts of the book. Naming them all takes long in a long story, so not with every key.
  const things = useMemo(() => linkThings(story).filter(({ kind }) => kind !== "book"), [story]);
  const links = things.filter(({ id }) => ids.includes(id) || added.includes(id));

  function save() {
    if (toPlainText(words).trim() === "") {
      setIsRefused(true);
      field.current?.querySelector<HTMLElement>("[role='textbox']")?.focus();
      return;
    }
    if (!relate(story, change, words, type, links)) return;
    const number = (kind: string) => links.filter((link) => link.kind === kind).length;
    const parts = [
      { number: number("scene"), thing: "scene" },
      { number: number("chapter"), thing: one },
    ].flatMap((part) => (part.number > 0 ? count(part.number, part.thing) : []));
    onSaid(
      `Idea added, and linked to ${listed(parts)}. It is in Ideas too, without a place on the board.`,
    );
    onClose();
  }

  return (
    <Dialog
      title="New narrative relationship"
      holdsWork
      onClose={onClose}
      buttons={
        <>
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
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <section aria-label="Connected" className={styles.part}>
          <h3>Connected</h3>
          <ul>
            {links.map(({ id, name }, at) => (
              <li key={id}>
                <span>{name}</span>
                {added.includes(id) && (
                  <button
                    type="button"
                    aria-label={`Take out ${name}`}
                    onClick={({ currentTarget }) => {
                      if (!focusBeside(currentTarget.closest("ul"), at)) more.current?.focus();
                      setAdded(added.filter((each) => each !== id));
                      setSaid(`${name} taken out.`);
                    }}
                  >
                    Take out
                  </button>
                )}
              </li>
            ))}
          </ul>
          <button ref={more} type="button" onClick={() => setIsChoosing(true)}>
            Link to scene or {one}…
          </button>
        </section>
        <div ref={field} className={styles.words}>
          <span aria-hidden="true">How are they connected?</span>
          <RichTextEditor
            label="How are they connected?"
            size="note"
            hasPickers={false}
            isFirst
            describedBy={hint}
            problem={isRefused ? problem : undefined}
            value={words}
            onChange={(text) => {
              setIsRefused(false);
              setWords(text);
            }}
          />
          {isRefused && (
            <p role="alert" id={problem}>
              Say how they are connected first.
            </p>
          )}
          <p id={hint} className={styles.hint}>
            And what is it for? One may cause the other, happen meanwhile, set it up or pay it off,
            foreshadow it, contrast with it or raise the stakes.
          </p>
        </div>
        <TypeChoice label="Kind" types={IDEA_TYPE_IDS} type={type} onChoose={setType} />
      </form>
      {isChoosing && (
        <ChooseLink
          title={`Link to a scene or ${one}`}
          what={`Scene or ${one}`}
          find={`Find a scene or ${one}`}
          choices={things.map((thing) => ({ ...thing, isLinked: links.includes(thing) }))}
          counted={(number) => `${number} found`}
          none={`No scenes or ${many} match.`}
          onLink={({ id, name }) => {
            setAdded([...added, id]);
            setSaid(`${name} added.`);
            setIsChoosing(false);
          }}
          onClose={() => setIsChoosing(false)}
        />
      )}
      <Said>{said}</Said>
    </Dialog>
  );
}
