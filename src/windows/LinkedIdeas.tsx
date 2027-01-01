import { SquareArrowOutUpRight, Unlink2 } from "lucide-react";
import { Button } from "react-aria-components/Button";
import { Tip } from "./Tip.tsx";
import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from "react";
import type { Belonging, Idea } from "../model/story.ts";
import { ideaWords } from "../model/titles.ts";
import { useSwitch } from "../state/useSwitch.ts";
import { colorWords } from "../theme/palettes.ts";
import { AddNote } from "../ui/AddNote.tsx";
import { focusBeside } from "../ui/focusBeside.ts";
import { unlinkDirectly } from "../ui/ideaActions.ts";
import { distinctIdeaNames, notesOf } from "../ui/ideaNames.ts";
import { TYPE_WORDS } from "../ui/ideaTypes.ts";
import { LinkIdea } from "../ui/LinkIdea.tsx";
import { ideaPaint } from "../ui/paint.ts";
import { usePartName } from "../ui/partName.ts";
import { Said } from "../ui/Said.tsx";
import { useSaid } from "../ui/useSaid.ts";
import type { ViewProps } from "../view.ts";
import styles from "./LinkedIdeas.module.css";

interface LinkedIdeasProps extends Pick<ViewProps, "story" | "change"> {
  /** The scene or chapter. */
  readonly link: Belonging;
  /** The title of that. */
  readonly name: string;
  /** What asks for them to be open and in sight. */
  readonly wanted?: { readonly id: string } | null;
  readonly onInspect: (idea: string) => void;
}

/** The ideas that are linked directly to a scene or a chapter. */
export function LinkedIdeas(props: LinkedIdeasProps) {
  const { story, change, link, name, wanted = null, onInspect } = props;
  const { ideas } = story;
  const [unfolded, turnDefault] = useSwitch("linked-ideas", true);
  // In another Inspector they can be open meanwhile.
  const [isOpen, setIsOpen] = useState(unfolded);
  const turn = () => {
    setIsOpen(!isOpen);
    if (unfolded === isOpen) turnDefault();
  };
  const [showsResolved, setShowsResolved] = useState(false);
  const [adding, setAdding] = useState<"note" | "link" | null>(null);
  const [said, setSaid] = useSaid();
  const part = usePartName("Linked ideas");
  const [body, heading] = [useId(), useId()];
  const fold = useRef<HTMLButtonElement>(null);
  const show = useEffectEvent(() => {
    if (!isOpen) turn();
    fold.current?.focus({ preventScroll: true });
    fold.current?.scrollIntoView({ block: "start" });
  });
  useEffect(() => {
    if (!wanted) return undefined;
    // The window can get the focus at the same moment, which would scroll it to the top.
    const frame = requestAnimationFrame(show);
    return () => cancelAnimationFrame(frame);
  }, [wanted]);
  const linked = useMemo(
    () => ideas.filter(({ belongsTo }) => belongsTo.some(({ id }) => id === link.id)),
    [ideas, link.id],
  );
  const names = useMemo(() => distinctIdeaNames(linked), [linked]);
  const resolved = linked.filter(({ where }) => where === "retired");
  const active = linked.filter(({ where }) => where === "board");
  const AddIdea = adding === "note" ? AddNote : LinkIdea;

  const cards = (which: readonly Idea[]) => (
    <ul className={styles.cards}>
      {which.map((idea, at) => (
        <Card
          key={idea.id}
          idea={idea}
          name={names.get(idea.id) ?? ""}
          heading={heading}
          onOpen={() => onInspect(idea.id)}
          onUnlink={(button) => {
            if (!focusBeside(button.closest("ul"), at, "button[aria-expanded]")) {
              button.closest("section")?.querySelector<HTMLElement>("[data-add-note]")?.focus();
            }
            if (!unlinkDirectly(story, change, idea.id, link.id)) return;
            setSaid(`${names.get(idea.id)} is no longer linked directly to “${name}”.`);
          }}
        />
      ))}
    </ul>
  );

  return (
    <section aria-label={part} className={styles.part}>
      <h3>
        <button
          ref={fold}
          id={heading}
          type="button"
          className={styles.fold}
          aria-expanded={isOpen}
          aria-controls={isOpen ? body : undefined}
          onClick={turn}
        >
          <span aria-hidden="true">{isOpen ? "▾" : "▸"}</span> Linked ideas
          {active.length > 0 && ` (${active.length})`}
        </button>
      </h3>
      <Said>{said}</Said>
      {isOpen && (
        <div id={body} className={styles.part}>
          {active.length > 0 && cards(active)}
          <div className={styles.row}>
            <button type="button" data-add-note onClick={() => setAdding("note")}>
              Add note…
            </button>
            <button type="button" onClick={() => setAdding("link")}>
              Link existing idea…
            </button>
          </div>
          {resolved.length > 0 && (
            <>
              <h4>
                <button
                  type="button"
                  className={styles.fold}
                  aria-expanded={showsResolved}
                  onClick={() => setShowsResolved(!showsResolved)}
                >
                  <span aria-hidden="true">{showsResolved ? "▾" : "▸"}</span> Resolved (
                  {resolved.length})
                </button>
              </h4>
              {showsResolved && cards(resolved)}
            </>
          )}
        </div>
      )}
      {adding && (
        <AddIdea
          story={story}
          change={change}
          link={link}
          name={name}
          onSaid={setSaid}
          onClose={() => setAdding(null)}
        />
      )}
    </section>
  );
}

interface CardProps {
  readonly idea: Idea;
  readonly name: string;
  /** The id of what gets the focus back when the card has gone. */
  readonly heading: string;
  readonly onOpen: () => void;
  readonly onUnlink: (button: Element) => void;
}

/** The title of an idea, which shows its notes when it has any. */
function Card({ idea, name, heading, onOpen, onUnlink }: CardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const notes = notesOf(ideaWords(idea));
  return (
    <li {...ideaPaint(idea)}>
      <div className={styles.actions}>
        <Tip words="Open idea" strip={null}>
          <Button aria-label={`Open ${name}`} data-or-focus={heading} onPress={onOpen}>
            <SquareArrowOutUpRight size={16} aria-hidden="true" />
          </Button>
        </Tip>
        <Tip words="Unlink idea" strip={null}>
          <Button aria-label={`Unlink ${name}`} onPress={({ target }) => onUnlink(target)}>
            <Unlink2 size={16} aria-hidden="true" />
          </Button>
        </Tip>
      </div>
      {notes === "" ? (
        <p>{name}</p>
      ) : (
        <button
          type="button"
          className={styles.fold}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span aria-hidden="true">{isOpen ? "▾" : "▸"}</span> {name}
        </button>
      )}
      {isOpen && notes !== "" && <p className={styles.notes}>{notes}</p>}
      <p className={styles.kind}>
        {[TYPE_WORDS.find(([type]) => type === idea.type)?.[1], colorWords(idea.color)]
          .filter(Boolean)
          .join(". ")}
      </p>
    </li>
  );
}
