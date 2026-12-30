import type { Guide } from "./guide.ts";

const PYRAMID = "https://reedsy.com/blog/guide/story-structure/freytags-pyramid/";

export const FREYTAGS_PYRAMID: Guide = {
  name: "Freytag’s Pyramid",
  purpose:
    "Follows a conflict as it rises to a turning point in the middle, and what comes of it afterwards.",
  background:
    "The German writer Gustav Freytag described it in 1863, mostly from the tragedies of the Greeks and of Shakespeare. The five parts needn’t be the acts of a play, or equally long. The examples are one reading of Shakespeare’s Macbeth.",
  source: "Reedsy",
  stages: [
    {
      name: "Exposition",
      hint: "We learn who matters, and what sets it all off.",
      purpose:
        "It gives the time, the place and the mood. Near its end something happens that starts the conflict.",
      example: "Macbeth, a loyal general, hears from three witches that he will be king.",
      link: `${PYRAMID}#1__introduction`,
    },
    {
      name: "Rising action",
      hint: "One step leads to the next, and the tension grows.",
      purpose:
        "Each act makes the next one harder to avoid. That is what leads to the climax: by then, there is only one way left to go.",
      example:
        "He murders the king in his sleep and takes the crown. To be safe he has to go on, and has his friend Banquo killed.",
      link: `${PYRAMID}#2__rise__or_rising_action`,
    },
    {
      name: "Climax",
      hint: "The story turns, and nothing can be the same.",
      purpose:
        "In Freytag’s view it stands in the middle and not near the end. Up to here things went one way. From here they go the other.",
      example:
        "At a feast, Macbeth sees the ghost of Banquo in his own chair. He has all he wanted, and his guests see that something is wrong.",
      link: `${PYRAMID}#3__climax`,
    },
    {
      name: "Falling action",
      hint: "What was done before now has its consequences.",
      purpose:
        "The forces that the rise set free turn against the one who began it. There can still be a last moment of hope.",
      example:
        "The nobles leave him and gather in England. Lady Macbeth walks in her sleep and can’t wash her hands clean.",
      link: `${PYRAMID}#4__return__or_fall`,
    },
    {
      name: "Resolution",
      hint: "The conflict ends, and we see what is left.",
      purpose:
        "Freytag called it the catastrophe. He wrote about tragedy, in which the hero is ruined here, and the word first meant only the final turn of a play. In another kind of story it can as well be a happy end.",
      example: "Macbeth falls to Macduff, and the son of the murdered king takes the throne.",
      link: `${PYRAMID}#5__catastrophe`,
    },
  ],
};
