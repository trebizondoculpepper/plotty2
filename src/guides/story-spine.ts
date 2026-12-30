import type { Guide } from "./guide.ts";

/** Straight to a sentence, on a page without places to go to. */
const SPINE = "https://www.aerogrammestudio.com/2013/06/05/back-to-the-story-spine/#:~:text=";

export const STORY_SPINE: Guide = {
  name: "Kenn Adams’s Story Spine",
  purpose:
    "Follows a routine that something disrupts. Each consequence causes the next one, until there is a new normal.",
  background:
    "Kenn Adams, who teaches and directs improvised theatre, made it in 1991 as eight beginnings of a sentence. It is the spine of a story and not all of it. The examples are one reading of the film Finding Nemo, which is also among the example stories.",
  source: "Aerogramme Writers’ Studio",
  stages: [
    {
      name: "Once",
      hint: "Someone lives somewhere.",
      purpose:
        "“Once upon a time…” It says who the story is about and where they are, in as few words as it can.",
      example: "In Finding Nemo a clownfish loses his family to a barracuda, all but one egg.",
      link: `${SPINE}Once%20upon%20a%20time%20there%20was%20a%20superhero`,
    },
    {
      name: "Every day",
      hint: "This is how life usually goes.",
      purpose:
        "“Every day…” It sets up the routine. The clearer the routine is, the more a reader feels its disruption.",
      example:
        "Every day Marlin warns his son of the ocean, and checks the way out again and again.",
      link: `${SPINE}Every%20day%2C%20he%20grew`,
    },
    {
      name: "One day",
      hint: "Something breaks the routine.",
      purpose:
        "“But one day…” This is what the story is about. All that follows should come from it, and not from chance.",
      example: "But one day Nemo swims out to a boat, to show that he can, and a diver takes him.",
      link: `${SPINE}But%20one%20day%2C%20he%20accepted`,
    },
    {
      name: "Because 1",
      hint: "The disruption has a first consequence.",
      purpose:
        "“Because of that…” Someone reacts to the disruption, or something gives way. It follows straight from what happened that day.",
      example:
        "Because of that, Marlin leaves the reef and follows the only trace, a diver’s mask with an address on it.",
      link: `${SPINE}Because%20of%20that%2C%20he%20fell`,
    },
    {
      name: "Because 2",
      hint: "The first consequence causes a second.",
      purpose:
        "“Because of that…” It wouldn’t have happened without the one before. If it only came after it, and not because of it, the chain is broken here.",
      example:
        "Because of that, he needs the way to Sydney, takes the wrong one among jellyfish, and wakes on the back of a turtle.",
      link: `${SPINE}Because%20of%20that%2C%20Syndrome%20was`,
    },
    {
      name: "Because 3",
      hint: "The second causes a third, and it can’t go on.",
      purpose:
        "“Because of that…” The consequences have grown until something must be decided. A story can have more or fewer than three.",
      example:
        "Because of that, his story travels ahead of him. Nemo hears that his father is coming, and dares to escape.",
      link: `${SPINE}Because%20of%20that%2C%20Syndrome%20could`,
    },
    {
      name: "Finally",
      hint: "The chain ends, in one way or another.",
      purpose:
        "“Until finally…” It answers what the disruption began. The routine is either restored or gone for good.",
      example:
        "Until finally Dory is caught in a net, and Marlin lets Nemo swim into it to save her.",
      link: `${SPINE}Until%20finally%2C%20Mr`,
    },
    {
      name: "Since then",
      hint: "There is a new normal.",
      purpose:
        "“And ever since then…” It stands beside the old routine, and the difference between the two is what the story did.",
      example: "And ever since then, Marlin waves when Nemo swims off to school.",
      link: `${SPINE}And%20ever%20since%20then%2C%20he`,
    },
  ],
};
