import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Trial errand",
  group: "genre",
  place: 10,
  guide: null,
  icon: "🧺",
  description: "Something has to be fetched, and isn’t there.",
  dependsOn: "The reader has to want the thing as much as the one who fetches it.",
  link: "https://example.com/errand",
  chapters: [chapter_all],
  scenes: [
    { chapter: chapter_all, title: "The list", prompt: "What is missing?" },
    { chapter: chapter_all, title: "The shelf", prompt: "Why is it empty?" },
  ],
};
