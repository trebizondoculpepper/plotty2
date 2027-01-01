import { useRef, useState, type FocusEvent, type RefObject } from "react";
import { RichTextEditor, type PassageFinder } from "../../editor/RichTextEditor.tsx";
import type { SelectedProse } from "../../editor/selectedProse.ts";
import { WaitingText } from "../../editor/WaitingText.tsx";
import type { Passage, PassageField, PassageNote } from "../../model/passages.ts";
import type { Scene } from "../../model/story.ts";
import { writeScene } from "../../model/tagLinks.ts";
import { sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { placeId } from "../../ui/sceneMoves.ts";
import { useSceneNames } from "../../ui/useSceneNames.ts";
import type { ViewProps } from "../../view.ts";
import { useIsNear } from "./useIsNear.ts";

const PLACEHOLDER = "Write this scene here...";
const NAMES = { precis: "Précis", text: "Main text" } as const;

/** The notes of the scene, and what the texts have to do with them. */
export interface NotesInText {
  /** Those that show. */
  readonly notes: readonly PassageNote[];
  /** The passages with a highlight in the scene, also those that don't show. */
  readonly known: readonly string[];
  /** The one that is open. */
  readonly selected: string | null;
  /** A note of the scene has a window of its own, from which the author can come to its passage. */
  readonly hasWindow: boolean;
  /** How much room it needs below its passage, in pixels. */
  readonly room: number;
  readonly onSelect: (id: string, withKeys: boolean) => void;
  readonly onAdd: (field: PassageField, passage: Passage) => void;
  readonly onLinkIdea: (field: PassageField, passage: Passage) => void;
  /** Moves words out of the main text. */
  readonly onMove: (chosen: SelectedProse) => void;
}

interface DraftProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
  readonly field: PassageField;
  readonly passages: NotesInText;
  readonly finder: RefObject<PassageFinder | null>;
  /** How much of the window is covered above the text while it is written in, in pixels. */
  readonly covered: number;
  readonly onWriting: () => void;
  readonly onLeave?: () => void;
}

/**
 * A text of a scene, to write in. It has an editor only near the window, and from then on
 * once something was written there, since the editor knows what Undo takes back. While a note is
 * open it has one too, which shows where the passage is.
 */
export function Draft({ scene, onWriting, onLeave, ...props }: DraftProps) {
  const area = useRef<HTMLDivElement>(null);
  const isNear = useIsNear(area);
  const [isWriting, setIsWriting] = useState(false);
  const [isWritten, setIsWritten] = useState(false);
  /** The focus came to the text before the editor, which then has to take it. */
  const [isAwaited, setIsAwaited] = useState(false);
  const label = `${NAMES[props.field]} of ${sceneTitle(scene)}`;
  const hasOpenNote = props.passages.selected !== null || props.passages.hasWindow;

  function onBlur({ currentTarget, relatedTarget }: FocusEvent) {
    if (currentTarget.contains(relatedTarget)) return;
    setIsWriting(false);
    setIsAwaited(false);
    onLeave?.();
  }

  return (
    <div
      ref={area}
      onFocus={() => {
        if (isWriting) return;
        setIsWriting(true);
        onWriting();
      }}
      onBlur={onBlur}
    >
      {isNear || isWriting || isWritten || isAwaited || hasOpenNote ? (
        <Editor
          {...props}
          scene={scene}
          label={label}
          startsWriting={isAwaited}
          onWritten={() => setIsWritten(true)}
        />
      ) : (
        <WaitingText
          label={label}
          describedBy={placeId(scene.id)}
          value={scene[props.field]}
          placeholder={PLACEHOLDER}
          onFocus={() => setIsAwaited(true)}
        />
      )}
    </div>
  );
}

interface EditorProps extends Omit<DraftProps, "onWriting" | "onLeave"> {
  readonly label: string;
  readonly startsWriting: boolean;
  readonly onWritten: () => void;
}

function Editor({ story, change, scene, field, onWritten, ...rest }: EditorProps) {
  const { covered, label, startsWriting, passages, finder } = rest;
  const { id } = scene;
  const names = useSceneNames({ story, change }, scene);
  return (
    <RichTextEditor
      label={label}
      describedBy={placeId(id)}
      size="paper"
      // The précis is notes for the author, here as in the Scene Inspector.
      hasSmartQuotes={field === "text"}
      covered={covered}
      startsWriting={startsWriting}
      placeholder={PLACEHOLDER}
      value={scene[field]}
      onChange={(words, named) => {
        onWritten();
        return attempt(story, change, (now) => writeScene(now, id, { [field]: words }, named));
      }}
      names={names}
      passages={{
        notes: passages.notes,
        known: passages.known,
        selected: passages.selected,
        room: passages.room,
        onSelect: passages.onSelect,
        onAdd: (passage) => passages.onAdd(field, passage),
        onLinkIdea: (passage) => passages.onLinkIdea(field, passage),
        ...(field === "text" && { onMove: passages.onMove }),
        finder,
      }}
    />
  );
}
