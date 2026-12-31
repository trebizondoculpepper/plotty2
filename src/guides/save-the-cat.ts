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
      example:
        "Groundhog Day opens with Phil waving his arms at a blank studio wall. On the monitor he seems to have the weather at his fingertips.",
      link: `${BEATS}#1__opening_image__1__`,
    },
    {
      name: "Theme Stated",
      hint: "Someone says what the story is about.",
      purpose:
        "It is often said in passing, to a hero who doesn’t yet understand it. The rest of the story puts it to the test.",
      example:
        "In Spider-Man, Uncle Ben tells Peter that having power makes him responsible for how he uses it. Peter will have to decide whether to stop a thief.",
      link: `${BEATS}#2__theme_stated__5__`,
    },
    {
      name: "Set-Up",
      hint: "We see the hero’s life, and what is missing.",
      purpose:
        "It introduces the people who matter, and the faults and habits that the story will change.",
      example:
        "In Groundhog Day, Phil sneers at the town’s big celebration and rushes his crew to leave. He can’t imagine why anyone would want to spend another day here.",
      link: `${BEATS}#3__set_up__1_10__`,
    },
    {
      name: "Catalyst",
      hint: "Something happens that can’t be ignored.",
      purpose: "It comes from outside, and ends the life that was just shown.",
      example:
        "In Groundhog Day, Phil wakes to the same radio broadcast. On the landing, the same man greets him with the same question. Yesterday has started again.",
      link: `${BEATS}#4__catalyst__10__`,
    },
    {
      name: "Debate",
      hint: "The hero doubts whether to act.",
      purpose:
        "It shows what the hero is afraid of, and what the choice will cost. Without it the next step seems easy.",
      example:
        "In The Matrix, Neo stands on a skyscraper ledge. Morpheus says the only way out is across the scaffolding. Neo looks down, loses his nerve and goes back inside.",
      link: `${BEATS}#5__debate__10_20__`,
    },
    {
      name: "Break into Two",
      hint: "The hero chooses, and enters a new situation.",
      purpose:
        "The second act begins. It counts that the hero decides it, and isn’t only carried along.",
      example:
        "In Groundhog Day, Phil decides he can do anything if tomorrow never comes. He drives down the railway tracks with the police in pursuit.",
      link: `${BEATS}#6__break_into_two__30__`,
    },
    {
      name: "B Story",
      hint: "A second story begins, often a relationship.",
      purpose:
        "It gives the main story room to breathe, and carries the theme. What the hero learns here helps at the end.",
      example:
        "In The Hunger Games, Peeta declares his love for Katniss on television. As she prepares to fight him in the arena, she has to work out whether he means it.",
      link: `${BEATS}#7__b_story__22__`,
    },
    {
      name: "Fun and Games",
      hint: "The new situation shows all that it can do.",
      purpose:
        "It keeps the promise that drew people to the story. The hero does well or badly, and the plot can wait a little.",
      example:
        "In Groundhog Day, Phil learns the exact second a guard looks away from the armoured van. He walks up, takes a bag of money and strolls off.",
      link: `${BEATS}#8__fun_and_games__20_50__`,
    },
    {
      name: "Midpoint",
      hint: "A victory or a defeat raises the stakes.",
      purpose:
        "It looks like the end, good or bad, and isn’t. From here on time is short, and what the hero wants begins to give way to what they need.",
      example:
        "In Groundhog Day, Phil uses dozens of rehearsed encounters to arrange Rita’s perfect evening. She sees through him and slaps him. Knowing every answer won’t win her trust.",
      link: `${BEATS}#9__midpoint__50__`,
    },
    {
      name: "Bad Guys Close In",
      hint: "Things fall apart, from outside and within.",
      purpose:
        "Opponents gather, and so do doubt and quarrels among friends. The bad guys needn’t be people.",
      example:
        "In Groundhog Day, Phil keeps trying to recreate his evening with Rita. Each attempt ends in another slap. Every morning he has to start again.",
      link: `${BEATS}#10__bad_guys_close_in__50_75__`,
    },
    {
      name: "All Is Lost",
      hint: "The hero is further from the goal than ever.",
      purpose:
        "It is the opposite of the midpoint. Something or someone ends here, and with it the old way of doing things.",
      example:
        "In Groundhog Day, Phil drives off a cliff to end the loop. At six the next morning the radio starts up again. Even death can’t get him out.",
      link: `${BEATS}#11__all_is_lost__75__`,
    },
    {
      name: "Dark Night of the Soul",
      hint: "The hero has no hope left, and no plan.",
      purpose:
        "It gives the loss its weight. In the quiet, the hero comes to see what the theme meant.",
      example:
        "In It’s a Wonderful Life, George has exhausted every way he can think of to replace the missing money. He stands alone on a bridge, convinced his family would be better off without him.",
      link: `${BEATS}#12__dark_night_of_the_soul__75_80__`,
    },
    {
      name: "Break into Three",
      hint: "The hero understands, and tries once more.",
      purpose:
        "The main story and the second one meet: what was learned in one gives the idea for the other.",
      example:
        "In Toy Story, Woody sees the name on Buzz’s boot and reminds him what he means to Andy. Buzz finds the strength to free them both, and the rivals work together to get home.",
      link: `${BEATS}#13__break_into_three__80__`,
    },
    {
      name: "Finale",
      hint: "The hero acts on it, and puts things right.",
      purpose:
        "What was set up is used now. The hero wins or loses as someone who has changed, and the world changes with them.",
      example:
        "In Groundhog Day, Phil spends the day racing from one small rescue to the next. At the party, Rita meets the people he’s helped without ever trying to impress her.",
      link: `${BEATS}#14__finale__80_99__`,
    },
    {
      name: "Final Image",
      hint: "A last picture mirrors the first.",
      purpose:
        "It is the “after” to the opening image. The same place, people or gesture, seen again, proves the change without a word about it.",
      example:
        "At the end of Groundhog Day, Phil looks out at fresh snow with Rita beside him. The man who spent the film trying to leave asks her to live there with him.",
      link: `${BEATS}#15__final_image__99_100__`,
    },
  ],
  perimeter: {
    concepts: [
      {
        name: "Thesis",
        over: 5,
        hint: "The world as it is, with what is wrong in it.",
        purpose:
          "Snyder’s word for the first act, here the first five beats. The more clearly it shows what is missing, the more the end can mend.",
        example:
          "In Groundhog Day, Phil looks down on the whole town and only wants to get away from it.",
        source: "Save the Cat",
        link: "https://savethecat.com/get-started#:~:text=ACT%201%3A%20The%20Ordinary%20World",
      },
      {
        name: "Antithesis",
        over: 7,
        hint: "The same world, turned upside down.",
        purpose:
          "Snyder’s word for the second act, here the seven beats from Break into Two to Dark Night of the Soul. Everything is the opposite of what the hero is used to, so their old ways fail.",
        example:
          "In Groundhog Day, the one day that Phil can’t stand is the only one he has. Whatever he does, it is gone in the morning.",
        source: "Save the Cat",
        link: "https://savethecat.com/get-started#:~:text=ACT%202%3A%20The%20Upside-Down%20World",
      },
      {
        name: "Synthesis",
        over: 3,
        hint: "What both worlds taught comes together.",
        purpose:
          "Snyder’s word for the third act, here the last three beats. The hero joins what they were with what they have learned, and makes something new of it.",
        example:
          "In Groundhog Day, Phil lives the same day once more and spends it on other people. The next morning is a new one.",
        source: "Save the Cat",
        link: "https://savethecat.com/get-started#:~:text=ACT%203%3A%20Merged%20World",
      },
    ],
  },
};
