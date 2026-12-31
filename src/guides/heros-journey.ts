import type { Guide } from "./guide.ts";

const JOURNEY = "https://reedsy.com/blog/guide/story-structure/heros-journey/";

export const HEROS_JOURNEY: Guide = {
  name: "Christopher Vogler’s Hero’s Journey",
  purpose:
    "Follows a hero who departs from everyday life, is tested in an unfamiliar world, and returns with something of worth.",
  background:
    "In 1949 Joseph Campbell described a pattern that he found in myths from all over the world, the monomyth, in seventeen stages. Christopher Vogler made these twelve from it for people who write films. A story needn’t have every stage, or one scene for each.",
  source: "Reedsy",
  stages: [
    {
      name: "Ordinary World",
      hint: "Everyday life, before anything happens.",
      purpose:
        "It shows what the hero stands to lose or to leave behind, and what is missing from it.",
      example:
        "In Shrek, the ogre eats supper alone, takes a mud bath and scares away anyone who comes near his swamp.",
      link: `${JOURNEY}#1__ordinary_world`,
    },
    {
      name: "Call to Adventure",
      hint: "Something asks the hero to leave it.",
      purpose: "It disturbs what was settled, and sets the question that the story will answer.",
      example:
        "In Shrek, the fairy-tale creatures turn up in the swamp. To get his home back, Shrek must go to Duloc and confront Lord Farquaad.",
      link: `${JOURNEY}#2__call_to_adventure`,
    },
    {
      name: "Refusal of the Call",
      hint: "The hero hesitates, or says no.",
      purpose: "The doubt shows what is at risk. It can be a scene of its own or a single line.",
      example:
        "In Star Wars, Obi-Wan asks Luke to come to Alderaan. Luke says he has to go home. His uncle needs him on the farm.",
      link: `${JOURNEY}#3__refusal_of_the_call`,
    },
    {
      name: "Meeting the Mentor",
      hint: "Someone gives advice, a gift or courage.",
      purpose:
        "The hero gets what they need to set out. It needn’t be a wise old person, or a person at all.",
      example:
        "In The Wizard of Oz, Dorothy wants to get home. Glinda gives her the ruby slippers and tells her to follow the yellow brick road to the Wizard.",
      link: `${JOURNEY}#4__meeting_the_mentor`,
    },
    {
      name: "Crossing the Threshold",
      hint: "The hero commits, and enters an unfamiliar world.",
      purpose:
        "From here on there is no easy way back. It closes the part of the story called departure.",
      example:
        "In The Matrix, Neo chooses the red pill and wakes in a pod. For the first time he sees the machines that have kept him there.",
      link: `${JOURNEY}#5__crossing_the_first_threshold`,
    },
    {
      name: "Tests, Allies, Enemies",
      hint: "The hero learns who helps and what the rules are.",
      purpose: "Smaller trials prepare for the great one, and show whom the hero can trust.",
      example:
        "In The Hunger Games, Katniss wakes in a tree with enemies camped below. Rue signals from another tree, pointing out a nest of tracker jackers that Katniss can drop on them.",
      link: `${JOURNEY}#6__tests__allies__enemies`,
    },
    {
      name: "Approach to the Cave",
      hint: "The hero prepares for the greatest danger.",
      purpose: "The story slows down before the worst. Plans are made, and fears are named.",
      example:
        "In The Wizard of Oz, Dorothy’s friends put on the guards’ uniforms so they can slip into the Witch’s castle to rescue her.",
      link: `${JOURNEY}#7__approach_to_the_inmost_cave`,
    },
    {
      name: "Ordeal",
      hint: "The hero faces what they fear most.",
      purpose:
        "It is a kind of death: the hero could lose everything, and something in them does end.",
      example:
        "In Finding Nemo, Marlin has spent years trying to keep his only son safe. Now he must let Nemo swim into a fishing net to save Dory, knowing he could lose him.",
      link: `${JOURNEY}#8__ordeal`,
    },
    {
      name: "Reward",
      hint: "The hero wins something by surviving it.",
      purpose:
        "There is a moment to breathe, and to see what was won. It may not be what the hero came for.",
      example:
        "In The Wizard of Oz, Dorothy melts the Witch. The guards hand her the broomstick she needs to take back to the Wizard.",
      link: `${JOURNEY}#9__reward__seizing_the_sword_`,
    },
    {
      name: "The Road Back",
      hint: "It is hard to go home.",
      purpose:
        "What the hero did has consequences. They must choose between going on and giving up.",
      example:
        "In The Wizard of Oz, Dorothy is about to fly home when Toto jumps out of the balloon. She runs after him and the balloon leaves without her.",
      link: `${JOURNEY}#10__the_road_back`,
    },
    {
      name: "Resurrection",
      hint: "A last test shows that the hero has changed.",
      purpose: "It asks for the opposite of what the hero would have done at the start.",
      example:
        "In Shrek, the ogre who used to scare people away stands before a laughing wedding crowd and tells Fiona he loves her.",
      link: `${JOURNEY}#11__resurrection`,
    },
    {
      name: "Return with the Elixir",
      hint: "The hero brings something back that helps others.",
      purpose: "It shows what the journey was for, and who is better for it.",
      example:
        "In Moana, Moana brings the art of wayfinding back to her island. She leads her people out to sea in the boats their ancestors once sailed.",
      link: `${JOURNEY}#12__return_with_the_elixir`,
    },
  ],
  perimeter: {
    concepts: [
      {
        name: "Departure",
        over: 5,
        hint: "The hero leaves the world that they know.",
        purpose:
          "It holds the first five stages. Campbell named three such parts for his hero’s journey, and Vogler’s stages fall into the same ones. It ends when the hero can no longer turn back.",
        example:
          "In Shrek, the ogre gives up the quiet of his swamp and sets out, because that is the only way to get it back.",
        source: "Wikipedia",
        link: "https://en.wikipedia.org/wiki/Hero%27s_journey#Departure",
      },
      {
        name: "Initiation",
        over: 4,
        hint: "In a strange world, trials make them someone else.",
        purpose:
          "It holds the four stages from the first tests to the reward. What helped at home helps no longer, and the hero has to change to go on.",
        example:
          "In Shrek, the ogre frees Fiona from a dragon. On the way home he finds that he likes to have company.",
        source: "Wikipedia",
        link: "https://en.wikipedia.org/wiki/Hero%27s_journey#Initiation",
      },
      {
        name: "Return",
        over: 3,
        hint: "They go home, and bring something with them.",
        purpose:
          "It holds the last three stages. The way back shows whether the change will last, and what the journey was worth to others.",
        example:
          "In Shrek, the ogre has his swamp to himself again and is lonely there. He goes after Fiona, and they come back together.",
        source: "Wikipedia",
        link: "https://en.wikipedia.org/wiki/Hero%27s_journey#Return",
      },
    ],
  },
};
