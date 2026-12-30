import type { Guide } from "./guide.ts";

/** Straight to what is said about each part, which has no place of its own on the page. */
const PARTS = "https://en.wikipedia.org/wiki/Kish%C5%8Dtenketsu#:~:text=";

export const KISHOTENKETSU: Guide = {
  name: "Kishōtenketsu",
  purpose:
    "Shows something, shows more of it, and then turns so that all of it is seen in another way. It needs no conflict.",
  background:
    "It began in Chinese poems of four lines, and spread to Korea, Japan and Vietnam. The name is Japanese, from those of its four parts: ki, shō, ten and ketsu. A story in this form can have a conflict too. The examples together are one story in four sentences, written for Plotty.",
  source: "Wikipedia",
  stages: [
    {
      name: "Introduction",
      hint: "We meet someone, in a place.",
      purpose: "In Japanese, ki. It only shows what is there. Nothing has to be wrong with it.",
      example: "Every morning an old woman puts two cups of tea on her table.",
      link: `${PARTS}Introduction%20(ki)%3A%20an%20introduction`,
    },
    {
      name: "Development",
      hint: "We learn more, without any great change.",
      purpose:
        "In Japanese, shō. It goes deeper into what was shown, and lets a reader believe that they understand it.",
      example: "She drinks one, and tells the empty chair what is in flower in the garden.",
      link: `${PARTS}Development%20(sh%C5%8D)%3A%20follows`,
    },
    {
      name: "Turn",
      hint: "Something unexpected shows it in another light.",
      purpose:
        "In Japanese, ten. It can seem to be about something else at first. Nobody has to win or lose: what changes is what the first two parts mean.",
      example:
        "Across the sea it is evening, and her sister puts two cups on a table and tells an empty chair about the snow.",
      link: `${PARTS}Twist%20(ten)%3A%20the%20story`,
    },
    {
      name: "Conclusion",
      hint: "The parts come together.",
      purpose:
        "In Japanese, ketsu. It lets the beginning and the turn stand side by side, and leaves the reader to feel how they fit.",
      example:
        "When the telephone rings, neither says good morning or good evening, only: yours is getting cold.",
      link: `${PARTS}Conclusion%20(ketsu)`,
    },
  ],
};
