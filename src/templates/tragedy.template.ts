import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Tragedy",
  group: "genre",
  place: 30,
  guide: "freytags-pyramid",
  icon: "🥀",
  description:
    "Give someone much to lose and one thing they fail to see. The mistake seems to pay at first, so the reader waits for the turn, and understanding arrives together with the fall.",
  dependsOn:
    "The fall comes from a mistake or a flaw of the main character, who isn’t simply bad. So it seems unavoidable afterwards, and moves the reader to pity and fear. Understanding comes too late.",
  link: "https://en.wikipedia.org/wiki/Tragedy",
  chapters: [chapter_all],
  scenes: [
    {
      chapter: chapter_all,
      title: "Standing",
      prompt: "What does the main character have to lose, and why do we care?",
    },
    {
      chapter: chapter_all,
      title: "Temptation",
      prompt: "What do they want too much, or fail to see?",
    },
    { chapter: chapter_all, title: "The Mistake", prompt: "What do they do that can’t be undone?" },
    { chapter: chapter_all, title: "The Rise", prompt: "How does it seem to work at first?" },
    { chapter: chapter_all, title: "The Reversal", prompt: "When does it turn against them?" },
    {
      chapter: chapter_all,
      title: "The Fall",
      prompt: "What do they understand too late, and what is destroyed?",
    },
  ],
};
