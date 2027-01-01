import { useEffect, useEffectEvent, useId, useRef } from "react";
import type { Color, Idea } from "../../model/story.ts";
import { ideaWords } from "../../model/titles.ts";
import { colorWords } from "../../theme/palettes.ts";
import { focusBeside } from "../../ui/focusBeside.ts";
import { notesOf } from "../../ui/ideaNames.ts";
import { tagType } from "../../model/tagTypes.ts";
import { ideaPaint } from "../../ui/paint.ts";
import styles from "./Ideas.module.css";

interface UnplacedProps {
  readonly ideas: readonly Idea[];
  readonly names: ReadonlyMap<string, string>;
  /** Fades the ideas without this colour. */
  readonly onlyColor: Color | null;
  /** The one to go to. Each time it is a new object. */
  readonly wanted: { readonly id: string } | null;
  readonly onOpen: (id: string) => void;
  /** Also says whether it was the only one. */
  readonly onPlace: (id: string, isOnly: boolean) => void;
}

/** The ideas that have no place on the board, until the author gives them one. */
export function Unplaced({ ideas, names, onlyColor, wanted, onOpen, onPlace }: UnplacedProps) {
  const heading = useId();
  const list = useRef<HTMLUListElement>(null);
  const goTo = useEffectEvent((id: string) => {
    const at = ideas.findIndex((idea) => idea.id === id);
    list.current?.children[at]?.querySelector("button")?.focus();
  });
  useEffect(() => {
    if (!wanted) return undefined;
    const frame = requestAnimationFrame(() => goTo(wanted.id));
    return () => cancelAnimationFrame(frame);
  }, [wanted]);
  return (
    <section aria-labelledby={heading} className={styles.aside}>
      <h2 id={heading}>Unplaced ideas ({ideas.length})</h2>
      <p>These have no place on the board yet.</p>
      <ul ref={list} className={styles.resolved}>
        {ideas.map((idea, at) => {
          const name = names.get(idea.id) ?? "";
          const notes = notesOf(ideaWords(idea));
          const color = colorWords(idea.color);
          const { name: type, icon } = tagType(idea.type);
          return (
            <li
              key={idea.id}
              data-unplaced={idea.id}
              data-dimmed={onlyColor !== null && idea.color !== onlyColor}
              {...ideaPaint(idea)}
            >
              <strong>{name}</strong>
              {notes !== "" && <p className={styles.notes}>{notes}</p>}
              <p>
                <span aria-hidden="true">{icon} </span>
                {[type, color].filter(Boolean).join(" · ")}
              </p>
              <div className={styles.row}>
                <button type="button" aria-label={`Open ${name}`} onClick={() => onOpen(idea.id)}>
                  Open
                </button>
                <button
                  type="button"
                  aria-label={`Put on the board: ${name}`}
                  onClick={({ currentTarget }) => {
                    onPlace(idea.id, !focusBeside(currentTarget.closest("ul"), at));
                  }}
                >
                  Put on the board
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
