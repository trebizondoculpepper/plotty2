import type { Guide } from "./guide.ts";

const ACTS = "https://reedsy.com/blog/guide/story-structure/three-act-structure/";

export const THREE_ACTS: Guide = {
  name: "Three-act structure",
  purpose:
    "Asks a question at the beginning, makes the answer hard to reach in the middle, and gives it at the end.",
  background:
    "That a story has a beginning, a middle and an end is as old as Aristotle. Syd Field gave the three acts these names for people who write films. They are parts of a story, and needn’t be its own acts or chapters. The examples are one reading of the film Back to the Future, which is also among the example stories.",
  source: "Reedsy",
  stages: [
    {
      name: "Setup",
      hint: "We meet someone, and something disturbs their life.",
      purpose:
        "It often has three beats: how things are, what disturbs them, and a decision after which there is no way back. That decision leads into the next act. Until then the question is whether anything will change. From then on it is whether they can get what they set out for.",
      example:
        "In Back to the Future Marty is afraid of becoming like his parents. Then he flees in a time machine, to the year in which they met. Will he become somebody? turns into: will he ever be born?",
      link: `${ACTS}#act_one__the_setup`,
    },
    {
      name: "Confrontation",
      hint: "What they want gets harder to reach.",
      purpose:
        "It often has three beats: obstacles that grow, something halfway that changes everything, and a setback that makes success look impossible. That setback leads into the last act. The question is no longer how they will get it, but whether they will dare one last attempt, and at what price.",
      example:
        "He has kept his parents from falling in love. Every attempt to mend it makes it worse, until his father stands up for himself. They kiss, and only the way home is open.",
      link: `${ACTS}#act_two__confrontation`,
    },
    {
      name: "Resolution",
      hint: "The question is answered, and life settles.",
      purpose:
        "It often has three beats: they gather themselves, the conflict is decided, and we see what life is like now. The answer can be yes, no, or yes to another question than the first.",
      example:
        "Lightning takes him home. Doc has read his warning after all, and at breakfast his family are other people.",
      link: `${ACTS}#act_three__resolution`,
    },
  ],
};
