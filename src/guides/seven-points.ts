import type { Guide } from "./guide.ts";

const POINTS = "https://reedsy.com/blog/guide/story-structure/seven-point-story-structure/";

export const SEVEN_POINTS: Guide = {
  name: "Dan Wells’s Seven-point structure",
  purpose:
    "Follows someone from one state to its opposite, by way of two turns, two moments of pressure and a midpoint where they begin to act.",
  background:
    "The novelist Dan Wells teaches it as a way to plan. He begins with the end, then takes its opposite for the beginning, and fills in the middle last. Here the points stand in the order of the story.",
  source: "Reedsy",
  stages: [
    {
      name: "Hook",
      hint: "Things are the opposite of how they will end.",
      purpose:
        "Together with the resolution it frames all that lies between. Whoever is brave at the end is afraid here.",
      example:
        "In The Silence of the Lambs, Clarice is still an FBI trainee. When her chief sends her to interview a prisoner, he gives her a questionnaire and strict instructions.",
      link: `${POINTS}#step_2__create_a_hook_that_juxtaposes_with_the_ending`,
    },
    {
      name: "Plot Turn 1",
      hint: "Something sets the story going.",
      purpose:
        "It brings in the conflict and takes the hero from the beginning towards the midpoint. The hero only reacts to it so far.",
      example:
        "In The Silence of the Lambs, Lecter gives Clarice a riddle. She follows it to a storage unit, where she finds a severed head. Her routine interview has become a murder investigation.",
      link: `${POINTS}#step_4_a___get_the_ball_rolling_with_plot_turn_1`,
    },
    {
      name: "Pinch 1",
      hint: "Pressure shows what is at stake.",
      purpose: "Whoever or whatever stands against the hero shows its strength for the first time.",
      example:
        "In The Silence of the Lambs, the killer takes Catherine Martin alive. Clarice knows from the earlier murders that she has only days to find her.",
      link: `${POINTS}#step_5_a___add_some_pressure_at_pinch_1`,
    },
    {
      name: "Midpoint",
      hint: "The hero stops reacting, and begins to act.",
      purpose:
        "Until here things happened to the hero. From here the hero decides, often because of something they have just understood. It is the hinge between the hook and the resolution.",
      example:
        "In Star Wars, Luke learns that Leia is aboard the Death Star and faces execution. Instead of waiting for Obi-Wan to get them out, he talks Han into a rescue.",
      link: `${POINTS}#step_3__break_the_story_into_two_with_the_midpoint`,
    },
    {
      name: "Pinch 2",
      hint: "It all goes wrong, and hope seems lost.",
      purpose:
        "The pressure is far greater than the first time, since the hero has now chosen a side. Help is gone, and they stand alone.",
      example:
        "In The Silence of the Lambs, Lecter escapes custody. Clarice has lost her one source inside the killer’s world, and Catherine is still missing.",
      link: `${POINTS}#step_5_b___kill_all_hope_with_pinch_2`,
    },
    {
      name: "Plot Turn 2",
      hint: "The hero finds the last thing they need.",
      purpose:
        "It takes the story from the midpoint to its end. What the hero finds is best something that was there all along.",
      example:
        "In The Silence of the Lambs, Clarice notices a moth in the house of a man she’s questioning. It’s the kind the killer leaves in his victims. She draws her gun.",
      link: `${POINTS}#step_4_b___use_plot_turn_2_as_a_final_push`,
    },
    {
      name: "Resolution",
      hint: "The conflict ends, and the hero has changed.",
      purpose:
        "All the other points lead here, so it is worth deciding first. Laid beside the hook, it shows how far the hero has come.",
      example:
        "In The Silence of the Lambs, the trainee who began by following orders has to act alone in a dark cellar. Clarice hears the killer cock his gun, shoots him and saves Catherine.",
      link: `${POINTS}#step_1__decide_on_your_resolution_first`,
    },
  ],
  perimeter: {
    concepts: [
      {
        name: "Reaction",
        over: 3.5,
        hint: "Things happen to them, and they respond.",
        purpose:
          "It goes from the beginning to the middle of the Midpoint. Others decide what happens, and the first pinch shows how little that will do.",
        example:
          "In The Silence of the Lambs, Clarice goes where she is sent and follows the hints that Lecter gives her.",
        source: "Writing Excuses",
        link: "https://writingexcuses.com/writing-excuses-7-41-seven-point-story-structure/#:~:text=from%20reaction%20to%20action",
      },
      {
        name: "Action",
        over: 3.5,
        hint: "They decide for themselves what happens next.",
        purpose:
          "It goes from the middle of the Midpoint to the end. The second pinch takes away what they relied on, so what they do now is their own.",
        example:
          "In The Silence of the Lambs, Clarice follows a lead of her own, and it takes her to the killer’s door.",
        source: "Writing Excuses",
        link: "https://writingexcuses.com/writing-excuses-7-41-seven-point-story-structure/#:~:text=Characters%20take%20control",
      },
    ],
  },
};
