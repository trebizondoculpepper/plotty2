import { RichTextEditor } from "../../editor/RichTextEditor.tsx";
import { addScene, editScene } from "../../model/story.ts";
import type { ViewProps } from "../../view.ts";

/** Writes in the first scene, on a page and in a note, and shows what the story then has. */
export function TrialText({ story, change }: ViewProps) {
  if (story.scenes.length === 0) {
    return (
      <button
        type="button"
        onClick={() =>
          change((now) => {
            const edit = addScene(now, null);
            return edit.ok ? edit.story : now;
          })
        }
      >
        Add a scene to write in
      </button>
    );
  }
  const [{ id, text, precis }] = story.scenes;
  const keep = (words: { text?: string; precis?: string }) =>
    change((now) => {
      const edit = editScene(now, id, words);
      return edit.ok ? edit.story : now;
    });
  return (
    <>
      <RichTextEditor
        label="Main text"
        size="page"
        placeholder="Write or paste this scene's text here..."
        value={text}
        onChange={(value) => keep({ text: value })}
      />
      <RichTextEditor
        label="Précis"
        size="note"
        value={precis}
        onChange={(value) => keep({ precis: value })}
      />
      <h2>In the story</h2>
      <pre data-testid="text">{text}</pre>
      <pre data-testid="precis">{precis}</pre>
      <button
        type="button"
        onClick={() => keep({ text: '<p onclick="x()">From <b>elsewhere</b><img src="x"></p>' })}
      >
        Change the text from elsewhere
      </button>
    </>
  );
}
