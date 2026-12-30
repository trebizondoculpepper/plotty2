import type { Guide } from "./guide.ts";

const ACTS = "https://reedsy.com/blog/guide/story-structure/three-act-structure/";

export const THREE_ACTS: Guide = {
  name: "Three-act structure",
  purpose:
    "Asks a question at the beginning, makes the answer hard to reach in the middle, and gives it at the end.",
  background:
    "That a story has a beginning, a middle and an end is as old as Aristotle. Syd Field gave the three acts these names for people who write films. They are parts of a story, and needn’t be its own acts or chapters. The examples are one reading of Cinderella.",
  source: "Reedsy",
  stages: [
    {
      name: "Setup",
      hint: "We meet someone, and something disturbs their life.",
      purpose:
        "It often has three beats: how things are, what disturbs them, and a decision after which there is no way back. That decision leads into the next act. Until then the question is whether anything will change. From then on it is whether they can get what they set out for.",
      example:
        "Cinderella lives as a servant in her own home. An invitation comes, and she is left behind. With help, she goes to the ball all the same. Will she ever get away? becomes: can she have this, and for how long?",
      link: `${ACTS}#act_one__the_setup`,
    },
    {
      name: "Confrontation",
      hint: "What they want gets harder to reach.",
      purpose:
        "It often has three beats: obstacles that grow, something halfway that changes everything, and a setback that makes success look impossible. That setback leads into the last act. The question is no longer how they will get it, but whether they will dare one last attempt, and at what price.",
      example:
        "She dances with the prince, and has to hide who she is. At midnight she flees and loses all but one slipper. Can she have this? becomes: will she be known for who she is?",
      link: `${ACTS}#act_two__confrontation`,
    },
    {
      name: "Resolution",
      hint: "The question is answered, and life settles.",
      purpose:
        "It often has three beats: they gather themselves, the conflict is decided, and we see what life is like now. The answer can be yes, no, or yes to another question than the first.",
      example:
        "The slipper goes from house to house. She is kept from it, and asks to try it all the same. It fits, and she leaves that house for good.",
      link: `${ACTS}#act_three__resolution`,
    },
  ],
};
