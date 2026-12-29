import { Extension, type Extensions } from "@tiptap/core";
import { BackgroundColor, Color, TextStyle } from "@tiptap/extension-text-style";
import { Placeholder } from "@tiptap/extensions";
import { Fragment, Slice } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { cleanPastedText } from "../model/cleanRichText.ts";
import { TagNames } from "./names.ts";
import { PassageMark } from "./passages.ts";

/** What the editor can do, which is only what rich text can hold. */
export function extensions(placeholder: string): Extensions {
  return [
    StarterKit.configure({
      blockquote: false,
      code: false,
      codeBlock: false,
      heading: false,
      horizontalRule: false,
      link: false,
      strike: false,
      trailingNode: false,
    }),
    TextStyle,
    Color,
    BackgroundColor,
    Placeholder.configure({ placeholder }),
    PassageMark,
    TagNames,
    Pasting,
  ];
}

const Pasting = Extension.create({
  name: "pasting",
  addProseMirrorPlugins: () => [
    new Plugin({
      props: {
        transformPastedHTML: cleanPastedText,
        // Plain text is pasted as it is, with a paragraph for each line, also an empty one.
        clipboardTextParser(text, _context, _plain, { state: { schema } }) {
          const lines = text.split(/\r\n|\r|\n/);
          const paragraphs = lines.map((line) =>
            schema.nodes.paragraph.create(null, line === "" ? null : schema.text(line)),
          );
          return new Slice(Fragment.from(paragraphs), 1, 1);
        },
      },
    }),
  ],
});
