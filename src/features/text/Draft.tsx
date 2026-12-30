import { useMemo, useRef, useState, type FocusEvent } from "react";
import { RichTextEditor, type PassageFinder } from "../../editor/RichTextEditor.tsx";
import { WaitingText } from "../../editor/WaitingText.tsx";
import { addNote, notesOn } from "../../model/passages.ts";
import type { Scene } from "../../model/story.ts";
import { writeScene } from "../../model/tagLinks.ts";
import { sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { placeId } from "../../ui/sceneMoves.ts";
import { useSceneNames } from "../../ui/useSceneNames.ts";
import type { ViewProps } from "../../view.ts";
import { useIsNear } from "./useIsNear.ts";

const PLACEHOLDER = "Write this scene here...";

interface DraftProps extends Pick<ViewProps, "story" | "change" | "onOpenNote"> {
  readonly scene: Scene;
  /** How much of the window is covered above the text while it is written in, in pixels. */
  readonly covered: number;
  readonly onWriting: () => void;
}

/**
 * The main text of a scene, to write in. It has an editor only near the window, and from then on
 * once something was written there, since the editor knows what Undo takes back.
 */
export function Draft({ scene, onWriting, ...props }: DraftProps) {
  const area = useRef<HTMLDivElement>(null);
  const isNear = useIsNear(area);
  const [isWriting, setIsWriting] = useState(false);
  const [isWritten, setIsWritten] = useState(false);
  /** The focus came to the text before the editor, which then has to take it. */
  const [isAwaited, setIsAwaited] = useState(false);
  const label = `Main text of ${sceneTitle(scene)}`;

  function onBlur({ currentTarget, relatedTarget }: FocusEvent) {
    if (currentTarget.contains(relatedTarget)) return;
    setIsWriting(false);
    setIsAwaited(false);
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
      {isNear || isWriting || isWritten || isAwaited ? (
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
          value={scene.text}
          placeholder={PLACEHOLDER}
          onFocus={() => setIsAwaited(true)}
        />
      )}
    </div>
  );
}

interface EditorProps extends Omit<DraftProps, "onWriting"> {
  readonly label: string;
  readonly startsWriting: boolean;
  readonly onWritten: () => void;
}

function Editor({ story, change, onOpenNote, scene, onWritten, ...rest }: EditorProps) {
  const { covered, label, startsWriting } = rest;
  const { id, text } = scene;
  const names = useSceneNames({ story, change }, scene);
  const notes = useMemo(() => notesOn(story, scene), [story, scene]);
  const finder = useRef<PassageFinder>(null);
  return (
    <RichTextEditor
      label={label}
      describedBy={placeId(id)}
      size="paper"
      covered={covered}
      startsWriting={startsWriting}
      placeholder={PLACEHOLDER}
      value={text}
      onChange={(words, named) => {
        onWritten();
        return attempt(story, change, (now) => writeScene(now, id, { text: words }, named));
      }}
      names={names}
      passages={{
        notes,
        selected: null,
        // They are written in the Scene Inspector. A click only puts the caret into the words.
        onSelect(note, withKeys) {
          if (withKeys) onOpenNote(id, note);
        },
        onAdd(passage) {
          const edit = attempt(story, change, (now) => addNote(now, id, "text", passage));
          if (edit.ok) onOpenNote(id, edit.thing.id);
        },
        finder,
      }}
    />
  );
}
