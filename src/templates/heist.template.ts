import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Heist",
  group: "genre",
  place: 40,
  guide: "save-the-cat",
  icon: "💎",
  description:
    "Establish the target, crew and plan so the audience understands the risks. Build suspense by disrupting the plan or withholding a key step until the payoff.",
  dependsOn:
    "A crew worth rooting for, and a plan whose risks the reader understands. If the plan works exactly as it was explained, there is no story. Either it goes wrong, or part of it was kept from the reader.",
  link: "https://nofilmschool.com/heist-movie-beats-template",
  chapters: [chapter_all],
  scenes: [
    {
      chapter: chapter_all,
      title: "The Target",
      prompt: "What will they take, from whom, and why does it matter to them?",
    },
    {
      chapter: chapter_all,
      title: "The Crew",
      prompt: "Who is needed, what can each do, and who can’t be trusted?",
    },
    {
      chapter: chapter_all,
      title: "The Plan",
      prompt: "How should it work? What isn’t the reader told?",
    },
    { chapter: chapter_all, title: "The Job Begins", prompt: "What goes just as planned?" },
    {
      chapter: chapter_all,
      title: "It Goes Wrong",
      prompt: "What did nobody expect, and who has to improvise?",
    },
    {
      chapter: chapter_all,
      title: "The Hidden Card",
      prompt: "What turns failure round, and was it there all along?",
    },
    {
      chapter: chapter_all,
      title: "Escape and After",
      prompt: "Who gets away, who doesn’t, and what did it cost?",
    },
  ],
};
