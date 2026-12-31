import type { Belonging, Story } from "../model/story.ts";

/** For a window that gives a scene or a chapter an idea, a new one or one that is there. */
export interface IdeaWindowProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  /** The scene or chapter that the idea is linked to. */
  readonly link: Belonging;
  /** The title of that. */
  readonly name: string;
  readonly onSaid: (words: string) => void;
  readonly onClose: () => void;
}
