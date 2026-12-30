import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Trial walk",
  group: "structure",
  place: 10,
  guide: "heros-journey",
  icon: "🥾",
  description: "Someone goes out and comes back.",
  link: "https://example.com/walk",
  chapters: [chapter_all],
  scenes: [
    { chapter: chapter_all, title: "The door", prompt: "Why go out at all?" },
    { chapter: chapter_all, title: "The hill", prompt: "What can be seen from there?" },
    { chapter: chapter_all, title: "The gate", prompt: "What is different at home?" },
  ],
};
