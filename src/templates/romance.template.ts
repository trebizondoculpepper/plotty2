import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Romance",
  group: "genre",
  place: 20,
  guide: "three-acts",
  icon: "❤️",
  description: "Two people find each other, lose each other, and choose love.",
  dependsOn:
    "The love story is the main story, and what keeps the two apart comes from inside them as much as from outside. The reader expects them to earn a hopeful ending.",
  link: "https://en.wikipedia.org/wiki/Romance_novel",
  chapters: [chapter_all],
  scenes: [
    {
      chapter: chapter_all,
      title: "Two Lives",
      prompt: "Who are they, and what is each missing or afraid of?",
    },
    { chapter: chapter_all, title: "They Meet", prompt: "What happens between them at once?" },
    { chapter: chapter_all, title: "Thrown Together", prompt: "Why can’t they simply walk away?" },
    {
      chapter: chapter_all,
      title: "Growing Closer",
      prompt: "What does each see in the other that nobody else does?",
    },
    {
      chapter: chapter_all,
      title: "It Could Work",
      prompt: "When do they first believe in it, and what haven’t they faced?",
    },
    { chapter: chapter_all, title: "Doubt", prompt: "Which old fear comes back?" },
    { chapter: chapter_all, title: "They Part", prompt: "How does fear win?" },
    {
      chapter: chapter_all,
      title: "Love Is Chosen",
      prompt: "What does it cost to come back, and what is their life now?",
    },
  ],
};
