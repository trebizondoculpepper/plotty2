import type { Guide } from "./guide.ts";

const BEATS = "https://reedsy.com/blog/guide/story-structure/save-the-cat-beat-sheet/";

export const SAVE_THE_CAT: Guide = {
  name: "Save the Cat beat sheet, by Blake Snyder",
  purpose:
    "Goes through a story in fifteen beats, from a first image to a last one that shows how much has changed.",
  background:
    "Blake Snyder, who wrote films, described it in his book from 2005 for people who write them too. The method also says how far into a film each beat falls, which is left out here. The names of the beats are his, and what is said about them is Plotty’s own. Plotty isn’t connected with Save the Cat or its owners.",
  source: "Reedsy",
  stages: [
    {
      name: "Opening Image",
      hint: "One picture shows the world as it is now.",
      purpose:
        "It is a “before”. The last beat is its “after”, so it helps to plan the two together. What is in this picture, and will be gone or different in that one?",
      link: `${BEATS}#1__opening_image__1__`,
    },
    {
      name: "Theme Stated",
      hint: "Someone says what the story is about.",
      purpose:
        "It is often said in passing, to a hero who doesn’t yet understand it. The rest of the story puts it to the test.",
      link: `${BEATS}#2__theme_stated__5__`,
    },
    {
      name: "Set-Up",
      hint: "We see the hero’s life, and what is missing.",
      purpose:
        "It introduces the people who matter, and the faults and habits that the story will change.",
      link: `${BEATS}#3__set_up__1_10__`,
    },
    {
      name: "Catalyst",
      hint: "Something happens that can’t be ignored.",
      purpose: "It comes from outside, and ends the life that was just shown.",
      link: `${BEATS}#4__catalyst__10__`,
    },
    {
      name: "Debate",
      hint: "The hero doubts whether to act.",
      purpose:
        "It shows what the hero is afraid of, and what the choice will cost. Without it the next step seems easy.",
      link: `${BEATS}#5__debate__10_20__`,
    },
    {
      name: "Break into Two",
      hint: "The hero chooses, and enters a new situation.",
      purpose:
        "The second act begins. It counts that the hero decides it, and isn’t only carried along.",
      link: `${BEATS}#6__break_into_two__30__`,
    },
    {
      name: "B Story",
      hint: "A second story begins, often a relationship.",
      purpose:
        "It gives the main story room to breathe, and carries the theme. What the hero learns here helps at the end.",
      link: `${BEATS}#7__b_story__22__`,
    },
    {
      name: "Fun and Games",
      hint: "The new situation shows all that it can do.",
      purpose:
        "It keeps the promise that drew people to the story. The hero does well or badly, and the plot can wait a little.",
      link: `${BEATS}#8__fun_and_games__20_50__`,
    },
    {
      name: "Midpoint",
      hint: "A victory or a defeat raises the stakes.",
      purpose:
        "It looks like the end, good or bad, and isn’t. From here on time is short, and what the hero wants begins to give way to what they need.",
      link: `${BEATS}#9__midpoint__50__`,
    },
    {
      name: "Bad Guys Close In",
      hint: "Things fall apart, from outside and within.",
      purpose:
        "Opponents gather, and so do doubt and quarrels among friends. The bad guys needn’t be people.",
      link: `${BEATS}#10__bad_guys_close_in__50_75__`,
    },
    {
      name: "All Is Lost",
      hint: "The hero is further from the goal than ever.",
      purpose:
        "It is the opposite of the midpoint. Something or someone ends here, and with it the old way of doing things.",
      link: `${BEATS}#11__all_is_lost__75__`,
    },
    {
      name: "Dark Night of the Soul",
      hint: "The hero has no hope left, and no plan.",
      purpose:
        "It gives the loss its weight. In the quiet, the hero comes to see what the theme meant.",
      link: `${BEATS}#12__dark_night_of_the_soul__75_80__`,
    },
    {
      name: "Break into Three",
      hint: "The hero understands, and tries once more.",
      purpose:
        "The main story and the second one meet: what was learned in one gives the idea for the other.",
      link: `${BEATS}#13__break_into_three__80__`,
    },
    {
      name: "Finale",
      hint: "The hero acts on it, and puts things right.",
      purpose:
        "What was set up is used now. The hero wins or loses as someone who has changed, and the world changes with them.",
      link: `${BEATS}#14__finale__80_99__`,
    },
    {
      name: "Final Image",
      hint: "A last picture mirrors the first.",
      purpose:
        "It is the “after” to the opening image. The same place, people or gesture, seen again, proves the change without a word about it.",
      link: `${BEATS}#15__final_image__99_100__`,
    },
  ],
};
