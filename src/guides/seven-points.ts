import type { Guide } from "./guide.ts";

const POINTS = "https://reedsy.com/blog/guide/story-structure/seven-point-story-structure/";

export const SEVEN_POINTS: Guide = {
  name: "Dan Wells’s Seven-point structure",
  purpose:
    "Follows someone from one state to its opposite, by way of two turns, two moments of pressure and a midpoint where they begin to act.",
  background:
    "The novelist Dan Wells teaches it as a way to plan. He begins with the end, then takes its opposite for the beginning, and fills in the middle last. Here the points stand in the order of the story. The examples are one small story, written for Plotty.",
  source: "Reedsy",
  stages: [
    {
      name: "Hook",
      hint: "Things are the opposite of how they will end.",
      purpose:
        "Together with the resolution it frames all that lies between. Whoever is brave at the end is afraid here.",
      example: "Noor cooks on a cargo ship. She sees a lot, and never says anything.",
      link: `${POINTS}#step_2__create_a_hook_that_juxtaposes_with_the_ending`,
    },
    {
      name: "Plot Turn 1",
      hint: "Something sets the story going.",
      purpose:
        "It brings in the conflict and takes the hero from the beginning towards the midpoint. The hero only reacts to it so far.",
      example: "Behind the flour she finds a family that is hiding in the hold.",
      link: `${POINTS}#step_4_a___get_the_ball_rolling_with_plot_turn_1`,
    },
    {
      name: "Pinch 1",
      hint: "Pressure shows what is at stake.",
      purpose: "Whoever or whatever stands against the hero shows its strength for the first time.",
      example:
        "The captain notices that food is missing. He locks the stores and says what he does with thieves.",
      link: `${POINTS}#step_5_a___add_some_pressure_at_pinch_1`,
    },
    {
      name: "Midpoint",
      hint: "The hero stops reacting, and begins to act.",
      purpose:
        "Until here things happened to the hero. From here the hero decides, often because of something they have just understood. It is the hinge between the hook and the resolution.",
      example: "Noor stops waiting for someone braver. She tells the crew, and asks them to help.",
      link: `${POINTS}#step_3__break_the_story_into_two_with_the_midpoint`,
    },
    {
      name: "Pinch 2",
      hint: "It all goes wrong, and hope seems lost.",
      purpose:
        "The pressure is far greater than the first time, since the hero has now chosen a side. Help is gone, and they stand alone.",
      example: "The captain finds the family and locks them up, with everyone who spoke for them.",
      link: `${POINTS}#step_5_b___kill_all_hope_with_pinch_2`,
    },
    {
      name: "Plot Turn 2",
      hint: "The hero finds the last thing they need.",
      purpose:
        "It takes the story from the midpoint to its end. What the hero finds is best something that was there all along.",
      example:
        "Everyone on board eats what Noor cooks, the officers too, and they trust her. She only has to speak to them.",
      link: `${POINTS}#step_4_b___use_plot_turn_2_as_a_final_push`,
    },
    {
      name: "Resolution",
      hint: "The conflict ends, and the hero has changed.",
      purpose:
        "All the other points lead here, so it is worth deciding first. Laid beside the hook, it shows how far the hero has come.",
      example:
        "The officers open the doors. In the harbour Noor stands before the officials and speaks for the family.",
      link: `${POINTS}#step_1__decide_on_your_resolution_first`,
    },
  ],
};
