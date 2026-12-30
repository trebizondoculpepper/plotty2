import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Horror",
  group: "genre",
  place: 50,
  guide: "three-acts",
  icon: "👻",
  description:
    "Start where life feels safe, and let the reader see the first sign. Dread grows from discovery to doubt to proof that comes too late, and facing the threat costs something and may not end it.",
  dependsOn:
    "The reader often knows before the characters do. Much of the fear lies in finding out, and in not being believed, more than in the threat itself.",
  link: "https://en.wikipedia.org/wiki/Horror_fiction",
  chapters: [chapter_all],
  scenes: [
    {
      chapter: chapter_all,
      title: "Normal Life",
      prompt: "What feels safe here, and what is slightly wrong?",
    },
    { chapter: chapter_all, title: "Onset", prompt: "What first sign does the reader see?" },
    { chapter: chapter_all, title: "Discovery", prompt: "Who finds out, and how?" },
    {
      chapter: chapter_all,
      title: "Confirmation",
      prompt: "Who doesn’t believe it, and what proves it too late?",
    },
    {
      chapter: chapter_all,
      title: "Confrontation",
      prompt: "How do they face it, and what must they give up?",
    },
    { chapter: chapter_all, title: "What Remains", prompt: "Is it really over?" },
  ],
};
