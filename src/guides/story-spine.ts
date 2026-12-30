import type { Guide } from "./guide.ts";

/** Straight to a sentence, on a page without places to go to. */
const SPINE = "https://www.aerogrammestudio.com/2013/06/05/back-to-the-story-spine/#:~:text=";

export const STORY_SPINE: Guide = {
  name: "Kenn Adams’s Story Spine",
  purpose:
    "Follows a routine that something disrupts. Each consequence causes the next one, until there is a new normal.",
  background:
    "Kenn Adams, who teaches and directs improvised theatre, made it in 1991 as eight beginnings of a sentence. It is the spine of a story and not all of it. The examples together tell one small story, written for Plotty.",
  source: "Aerogramme Writers’ Studio",
  stages: [
    {
      name: "Once",
      hint: "Someone lives somewhere.",
      purpose:
        "“Once upon a time…” It says who the story is about and where they are, in as few words as it can.",
      example: "Once upon a time, Ada was the lamplighter of a town by the sea.",
      link: `${SPINE}Once%20upon%20a%20time%20there%20was%20a%20superhero`,
    },
    {
      name: "Every day",
      hint: "This is how life usually goes.",
      purpose:
        "“Every day…” It sets up the routine. The clearer the routine is, the more a reader feels its disruption.",
      example: "Every day at dusk she lit all the lamps, and nobody noticed.",
      link: `${SPINE}Every%20day%2C%20he%20grew`,
    },
    {
      name: "One day",
      hint: "Something breaks the routine.",
      purpose:
        "“But one day…” This is what the story is about. All that follows should come from it, and not from chance.",
      example: "But one day the ship with the lamp oil didn’t come, and the town stayed dark.",
      link: `${SPINE}But%20one%20day%2C%20he%20accepted`,
    },
    {
      name: "Because 1",
      hint: "The disruption has a first consequence.",
      purpose:
        "“Because of that…” Someone reacts to the disruption, or something gives way. It follows straight from what happened that day.",
      example: "Because of that, people stayed at home, and the evening market closed.",
      link: `${SPINE}Because%20of%20that%2C%20he%20fell`,
    },
    {
      name: "Because 2",
      hint: "The first consequence causes a second.",
      purpose:
        "“Because of that…” It wouldn’t have happened without the one before. If it only came after it, and not because of it, the chain is broken here.",
      example:
        "Because of that, the fishermen had nobody to sell to, and rowed out at night to the next town.",
      link: `${SPINE}Because%20of%20that%2C%20Syndrome%20was`,
    },
    {
      name: "Because 3",
      hint: "The second causes a third, and it can’t go on.",
      purpose:
        "“Because of that…” The consequences have grown until something must be decided. A story can have more or fewer than three.",
      example:
        "Because of that, they were still at sea when the fog came, with no light to steer by.",
      link: `${SPINE}Because%20of%20that%2C%20Syndrome%20could`,
    },
    {
      name: "Finally",
      hint: "The chain ends, in one way or another.",
      purpose:
        "“Until finally…” It answers what the disruption began. The routine is either restored or gone for good.",
      example:
        "Until finally Ada knocked on every door, and the whole town stood on the quay with candles until the boats were home.",
      link: `${SPINE}Until%20finally%2C%20Mr`,
    },
    {
      name: "Since then",
      hint: "There is a new normal.",
      purpose:
        "“And ever since then…” It stands beside the old routine, and the difference between the two is what the story did.",
      example:
        "And ever since then, each house lights a lamp of its own, and people greet Ada by name.",
      link: `${SPINE}And%20ever%20since%20then%2C%20he`,
    },
  ],
};
