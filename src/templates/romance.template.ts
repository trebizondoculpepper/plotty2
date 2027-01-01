import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Romantic Comedy",
  group: "genre",
  place: 20,
  guide: "three-acts",
  icon: "❤️",
  description:
    "Put two people who clash among friends who see more than they do. What is funny between them turns into closeness, until fear or bad timing keeps them quiet. Then an honest choice gives an early joke its meaning.",
  dependsOn:
    "The comedy comes from how the two differ, and from the people around them, more than from jokes beside the story. The reader hopes for them until the end, which needn’t be a wedding.",
  link: "https://en.wikipedia.org/wiki/Romantic_comedy",
  chapters: [chapter_all],
  scenes: [
    {
      chapter: chapter_all,
      title: "Two Lives",
      prompt: "Who are they, who surrounds them, and what does each get wrong about love?",
    },
    {
      chapter: chapter_all,
      title: "They Meet",
      prompt: "What goes awkwardly between them, and which difference does it show?",
    },
    {
      chapter: chapter_all,
      title: "Thrown Together",
      prompt: "What keeps bringing them back to each other?",
    },
    {
      chapter: chapter_all,
      title: "Growing Closer",
      prompt: "Which habit or running joke becomes theirs alone?",
    },
    {
      chapter: chapter_all,
      title: "Crossed Wires",
      prompt: "What do their friends see, or muddle, that the two of them miss?",
    },
    {
      chapter: chapter_all,
      title: "Bad Timing",
      prompt: "When could one of them be honest, and what gets in the way?",
    },
    { chapter: chapter_all, title: "They Part", prompt: "What does each day apart make plain?" },
    {
      chapter: chapter_all,
      title: "Love Is Chosen",
      prompt:
        "What truth does one of them risk, and which small thing from before does it bring back?",
    },
  ],
};
