import type { Guide } from "./guide.ts";

const CIRCLE = "https://reedsy.com/blog/guide/story-structure/dan-harmon-story-circle/";

export const STORY_CIRCLE: Guide = {
  name: "Dan Harmon’s Story Circle",
  purpose:
    "Follows someone who wants something, leaves what they know to get it, pays for it, and comes home changed.",
  background:
    "Dan Harmon, who writes for television, drew it from Joseph Campbell’s hero’s journey. The top half is the familiar world and the bottom half the unfamiliar one.",
  source: "Reedsy",
  stages: [
    {
      name: "You",
      hint: "Someone is in a place that they know.",
      purpose:
        "It shows who the story is about and what is normal for them, so that a reader can tell later what has changed. Often they are comfortable there, but not whole.",
      link: `${CIRCLE}#1__a_character_is_in_a_zone_of_comfort`,
    },
    {
      name: "Need",
      hint: "Something is missing, or they want something.",
      purpose:
        "It gives the story its direction. What they want and what they need can be two things, and the difference often carries the ending.",
      link: `${CIRCLE}#2__but_they_want_something`,
    },
    {
      name: "Go",
      hint: "They cross into a situation that is new to them.",
      purpose:
        "Here the story leaves the familiar half of the circle. It is stronger when they choose to go, or can’t easily turn round.",
      link: `${CIRCLE}#3__they_enter_an_unfamiliar_situation`,
    },
    {
      name: "Search",
      hint: "They try, fail and adapt.",
      purpose:
        "What worked at home no longer does. Each attempt takes something away from them that they were used to, or teaches them something.",
      link: `${CIRCLE}#4__adapt_to_it`,
    },
    {
      name: "Find",
      hint: "They get what they wanted.",
      purpose:
        "It stands opposite the beginning, at the bottom of the circle. What they find may turn out to be something other than they expected.",
      link: `${CIRCLE}#5__get_what_they_wanted`,
    },
    {
      name: "Take",
      hint: "They pay a heavy price for it.",
      purpose:
        "Getting it has a cost, which shows how much it is worth to them. Without a price, the change that follows is hard to believe.",
      link: `${CIRCLE}#6__pay_a_heavy_price_for_it`,
    },
    {
      name: "Return",
      hint: "They go back to where they began.",
      purpose:
        "It mirrors the moment when they left. They bring back what they found, and the familiar world tests whether it holds.",
      link: `${CIRCLE}#7__then_return_to_their_familiar_situation`,
    },
    {
      name: "Change",
      hint: "They are no longer who they were.",
      purpose:
        "It answers the first stage. The place may be the same, and what they do in it now shows the difference.",
      link: `${CIRCLE}#8__having_changed`,
    },
  ],
  perimeter: {
    isCross: true,
    concepts: [
      {
        name: "Order",
        hint: "Things are as they usually are, and everyone knows the rules.",
        purpose:
          "It lies opposite Chaos. The first and the last stage meet here, so that one can see what the way round has changed.",
      },
      {
        name: "Familiar",
        hint: "They are among what they know.",
        purpose:
          "It lies opposite Death. The more a reader sees of what is familiar, the more it means to leave it.",
      },
      {
        name: "Ignorance",
        hint: "They don’t know yet what they need, or what it will cost.",
        purpose:
          "It lies opposite Enlightenment. On this side the story goes down, and each step takes them further from what they were sure of.",
      },
      {
        name: "Unfamiliar",
        hint: "They are on new ground, where old habits don’t help.",
        purpose: "It lies opposite Life. Here they have to try, and can fail.",
      },
      {
        name: "Chaos",
        hint: "The old rules are gone, and nothing is certain.",
        purpose:
          "It lies opposite Order. At the bottom of the circle they are as far from home as they will ever be, and find what they came for.",
      },
      {
        name: "Death",
        hint: "Something ends, or something in them does.",
        purpose:
          "It lies opposite Familiar. It needn’t be a person who dies. It can be a hope, or who they believed they were.",
      },
      {
        name: "Enlightenment",
        hint: "They have understood something, and take it with them.",
        purpose:
          "It lies opposite Ignorance. On this side the story goes up again, and they know what they do.",
      },
      {
        name: "Life",
        hint: "They live in the world that they know again, and differently.",
        purpose:
          "It lies opposite Unfamiliar. What they have learned has to hold in ordinary days.",
      },
    ],
  },
};
