import { memo, useMemo } from "react";
import { cleanRichText } from "../model/cleanRichText.ts";
import type { RichText } from "../model/story.ts";

interface FormattedTextProps {
  readonly text: RichText;
  readonly className?: string;
}

/** Formatted text to read. It is cleaned once more, and highlights of notes don't show. */
export const FormattedText = memo(({ text, className }: FormattedTextProps) => {
  const clean = useMemo(() => ({ __html: cleanRichText(text) }), [text]);
  // oxlint-disable-next-line react/no-danger -- only what the cleaning lets through
  return <div data-formatted className={className} dangerouslySetInnerHTML={clean} />;
});
FormattedText.displayName = "FormattedText";
