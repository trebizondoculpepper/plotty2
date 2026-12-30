import { tagType } from "../../model/tagTypes.ts";
import { useId, useState } from "react";
import { linkable, linkBetween, linksOf, type Pair } from "../../model/ideaLinks.ts";
import type { Idea, Story } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { Dialog } from "../../ui/Dialog.tsx";
import { TYPE_WORDS } from "./types.ts";
import styles from "./Ideas.module.css";

/** What the window for links is open for. */
export type Linking =
  /** A new idea, or another one on the board, for the idea with this id. */
  | { readonly kind: "new" | "to"; readonly id: string }
  /** The link between two ideas. */
  | { readonly kind: "link"; readonly between: Pair };

interface IdeaLinksProps {
  readonly story: Story;
  readonly idea: Idea;
  readonly names: ReadonlyMap<string, string>;
  readonly onLink: (linking: Linking) => void;
  /** Goes to a linked idea, wherever it is. */
  readonly onGoTo: (idea: Idea) => void;
  /** Those of the filter. */
  readonly isShown: (idea: Idea) => boolean;
  /** What the idea is joined to through hidden ones, in words. */
  readonly through: readonly string[];
}

/** The links of the selected idea, and the buttons that make new ones. */
export function IdeaLinks(props: IdeaLinksProps) {
  const { story, idea, names, onLink, onGoTo, isShown, through } = props;
  const about = useId();
  const links = linksOf(story, idea.id);
  return (
    <section aria-label="Links" className={styles.links}>
      <div className={styles.row}>
        <button type="button" onClick={() => onLink({ kind: "new", id: idea.id })}>
          New linked idea…
        </button>
        {linkable(story, idea.id).length > 0 && (
          <button type="button" onClick={() => onLink({ kind: "to", id: idea.id })}>
            Link to…
          </button>
        )}
      </div>
      {links.length > 0 && (
        <ul>
          {links.map(({ idea: other, label }) => (
            <li key={other.id}>
              <button
                type="button"
                title="Edit the link"
                aria-describedby={`${about}-${other.id}`}
                onClick={() => onLink({ kind: "link", between: [idea.id, other.id] })}
              >
                {label !== "" && <small>{label}</small>}
                <span>{names.get(other.id)}</span>
              </button>
              <button
                type="button"
                aria-label={`Go to ${names.get(other.id)}`}
                aria-describedby={`${about}-${other.id}`}
                onClick={() => onGoTo(other)}
              >
                Go to
              </button>
              <small id={`${about}-${other.id}`}>{kindOf(story, other, isShown(other))}</small>
            </li>
          ))}
        </ul>
      )}
      {through.length > 0 && <p>Through hidden ideas: {through.join("; ")}.</p>}
    </section>
  );
}

/** "Theme, hidden now. Tag: Kindness repaid, Emotion." */
function kindOf(story: Story, idea: Idea, isShown: boolean): string {
  const type = TYPE_WORDS.find(([each]) => each === idea.type)?.[1];
  const things = [...idea.tags, ...idea.became.map(({ id }) => id)].flatMap((id) => {
    const scene = story.scenes.find((each) => each.id === id);
    const tag = story.tags.find((each) => each.id === id);
    if (scene) return ` Scene: ${sceneTitle(scene)}.`;
    return tag ? ` Tag: ${tag.name}, ${tagType(tag.type).name}.` : [];
  });
  return `${type}${isShown ? "" : ", hidden now"}.${things.join("")}`;
}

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
        className={styles.adding}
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
