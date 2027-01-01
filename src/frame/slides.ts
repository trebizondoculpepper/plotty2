import scenes from "./slides/scenes.png";
import text from "./slides/text.png";
import threads from "./slides/threads.png";
import wheel from "./slides/wheel.png";

export interface Slide {
  readonly title: string;
  readonly caption: string;
  readonly picture: string;
  /** What can be seen in the picture, for who can't see it. */
  readonly shows: string;
}

/**
 * Julius Caesar in four views, for who doesn't know Plotty yet. `npm run welcome-slides` makes the
 * pictures.
 */
export const SLIDES: readonly Slide[] = [
  {
    title: "The whole story on the Wheel",
    caption:
      "Julius Caesar in five acts. Each scene has its place in the circle, so you see at once where the story turns. “Two speeches” is near the bottom, just past the middle.",
    picture: wheel,
    shows:
      "A wheel of eighteen scenes inside a ring with five acts. “Two speeches” in Act III has a thick outline. In the middle stand Exposition, Rising action, Climax, Falling action and Resolution.",
  },
  {
    title: "The same scene in Scenes",
    caption:
      "Each act is a column of cards. Here is “Two speeches” again, after Antony has shaken the killers’ hands. Move a card, and the Wheel follows.",
    picture: scenes,
    shows:
      "Three columns of cards, Act II, Act III and Act IV. “Two speeches” is the third card of Act III.",
  },
  {
    title: "One character in Threads",
    caption:
      "Follow Mark Antony from scene to scene. He is spared, he shakes hands, and in “Two speeches” he turns the crowd.",
    picture: threads,
    shows:
      "The thread of Mark Antony is a line of steps, each with the title of a scene. Step 4, “Two speeches”, is marked, and says “turns the crowd”.",
  },
  {
    title: "A question beside the words in Text",
    caption:
      "Read and write the story from beginning to end. A note in the margin keeps a question beside the words that it is about: What changed the crowd’s mind?",
    picture: text,
    shows:
      "The scene “Two speeches” in Text. The words “Antony gives them the body, the wounds and the will” are highlighted, and beside them in the margin is the note “What changed the crowd’s mind?”.",
  },
];
