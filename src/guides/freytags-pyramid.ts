import type { Guide } from "./guide.ts";

const PYRAMID = "https://reedsy.com/blog/guide/story-structure/freytags-pyramid/";

export const FREYTAGS_PYRAMID: Guide = {
  name: "Freytag’s Pyramid",
  purpose:
    "Follows a conflict as it rises to a turning point in the middle, and what comes of it afterwards.",
  background:
    "The German writer Gustav Freytag described it in 1863, mostly from the tragedies of the Greeks and of Shakespeare. The five parts needn’t be the acts of a play, or equally long. The examples are one reading of Shakespeare’s Julius Caesar, which is also among the example stories.",
  source: "Reedsy",
  stages: [
    {
      name: "Exposition",
      hint: "We learn who matters, and what sets it all off.",
      purpose:
        "It gives the time, the place and the mood. Near its end something happens that starts the conflict.",
      example:
        "In Julius Caesar, Rome cheers Caesar’s triumph. As the crowd passes, Cassius draws Brutus aside to ask how one man came to tower over them both.",
      link: `${PYRAMID}#1__introduction`,
    },
    {
      name: "Rising action",
      hint: "One step leads to the next, and the tension grows.",
      purpose:
        "Each act makes the next one harder to avoid. That is what leads to the climax: by then, there is only one way left to go.",
      example:
        "In Julius Caesar, Brutus joins the plot. The conspirators need Caesar at the Capitol, but his wife persuades him to stay home. Then Decius changes his mind.",
      link: `${PYRAMID}#2__rise__or_rising_action`,
    },
    {
      name: "Climax",
      hint: "The story turns, and nothing can be the same.",
      purpose:
        "In Freytag’s view it stands in the middle and not near the end. Up to here things went one way. From here they go the other.",
      example:
        "In Julius Caesar, Brutus has persuaded the crowd that Caesar had to die. Antony shows them the wounds in Caesar’s body and the crowd turns on the conspirators.",
      link: `${PYRAMID}#3__climax`,
    },
    {
      name: "Falling action",
      hint: "What was done before now has its consequences.",
      purpose:
        "The forces that the rise set free turn against the one who began it. There can still be a last moment of hope.",
      example:
        "In Julius Caesar, the men who killed Caesar to save Rome have to flee it. Brutus and Cassius raise armies and quarrel on the eve of battle.",
      link: `${PYRAMID}#4__return__or_fall`,
    },
    {
      name: "Resolution",
      hint: "The conflict ends, and we see what is left.",
      purpose:
        "Freytag called it the catastrophe. He wrote about tragedy, in which the hero is ruined here, and the word first meant only the final turn of a play. In another kind of story it can as well be a happy end.",
      example:
        "In Julius Caesar, Cassius and Brutus both take their own lives. Their enemy Antony honours Brutus, and Octavius orders a soldier’s burial for him.",
      link: `${PYRAMID}#5__catastrophe`,
    },
  ],
  perimeter: {
    concepts: [
      {
        name: "Play",
        over: 2.5,
        hint: "The hero acts, and the others have to answer.",
        purpose:
          "Freytag divides a drama into two halves that meet at the climax. In this one the hero’s will drives the action upwards. He also knows plays where the opponents drive the first half.",
        example: "In Julius Caesar, Brutus and the others plan the murder and carry it out.",
        source: "the blog asotirica, in Freytag’s own words",
        link: "https://asotirica.blogspot.com/2009/02/freytag-dramatic-technique-chapter-2.html#:~:text=one-sided%20or%20full%20of%20consequence",
      },
      {
        name: "Counterplay",
        over: 2.5,
        hint: "What the hero has done comes back at them.",
        purpose:
          "Freytag’s word for the opposing forces. In this half they drive the action, and grow stronger until the end. In the plays where the opponents drive the first half, the hero drives this one.",
        example:
          "In Julius Caesar, Antony turns the crowd against the murderers. They have to flee, and are defeated.",
        source: "the blog asotirica, in Freytag’s own words",
        link: "https://asotirica.blogspot.com/2009/02/freytag-dramatic-technique-chapter-2.html#:~:text=what%20he%20has%20done%20reacts%20upon",
      },
    ],
  },
};
