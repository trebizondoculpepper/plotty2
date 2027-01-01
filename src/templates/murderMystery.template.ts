import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Murder mystery",
  group: "genre",
  place: 10,
  guide: "three-acts",
  icon: "🔍",
  description:
    "Open with a crime in a closed circle where everyone hides something. Each clue narrows the answer while a false lead bends it, until one detail seen in a new way makes everything fit.",
  dependsOn:
    "Fair play. The reader gets every clue that the detective gets, and could work out the answer before it is given. Two stories run at once: the hidden one of the crime, and the open one of finding out. Suspects need secrets of their own, so that false leads have a reason. The culprit can also lay a false trail on purpose, as long as the reader could see through it.",
  link: "https://en.wikipedia.org/wiki/Whodunit",
  chapters: [chapter_all],
  scenes: [
    {
      chapter: chapter_all,
      title: "The Closed World",
      prompt: "Who is here, and what do they hide from each other?",
    },
    {
      chapter: chapter_all,
      title: "The Crime",
      prompt: "Who is killed, and what is strange about it?",
    },
    {
      chapter: chapter_all,
      title: "The Detective",
      prompt: "Who sets out to find the answer, and why do they care?",
    },
    {
      chapter: chapter_all,
      title: "Suspects and Clues",
      prompt: "Who had a reason and a chance? Which true clue is in plain sight?",
    },
    {
      chapter: chapter_all,
      title: "The False Lead",
      prompt:
        "What sends the detective down the wrong path? Is someone hiding an innocent secret, or deliberately misleading the investigation?",
    },
    {
      chapter: chapter_all,
      title: "The Setback",
      prompt: "What proves the first theory wrong, or raises the danger?",
    },
    {
      chapter: chapter_all,
      title: "The Missing Piece",
      prompt: "Which detail, seen in a new way, makes everything fit?",
    },
    {
      chapter: chapter_all,
      title: "The Reveal",
      prompt: "Who did it, how and why, and which earlier clues prove it?",
    },
  ],
};
