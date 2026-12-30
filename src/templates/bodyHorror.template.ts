import type { Template } from "../model/template.ts";

const chapter_all = { title: "Chapter 1" };

export const template: Template = {
  name: "Body horror",
  group: "genre",
  place: 60,
  guide: null,
  icon: "🪰",
  description:
    "Begin with a small change that can be hidden, or even enjoyed. It speeds up, drives others away and defeats every cure, until the question is no longer how to stop it but who is left.",
  dependsOn:
    "The threat is one’s own body, so there is nowhere to run. Control is lost a little at a time, and seldom through one act of violence. The change is also about something else, such as illness, desire, ageing or who one is, and those who love the person have to watch.",
  link: "https://en.wikipedia.org/wiki/Body_horror",
  chapters: [chapter_all],
  scenes: [
    {
      chapter: chapter_all,
      title: "An Ordinary Body",
      prompt: "How does this person live in their body, and what is uneasy already?",
    },
    { chapter: chapter_all, title: "The Breach", prompt: "What gets in, or is done to them?" },
    {
      chapter: chapter_all,
      title: "First Signs",
      prompt: "What small change is hidden, or even enjoyed?",
    },
    {
      chapter: chapter_all,
      title: "It Speeds Up",
      prompt: "When does the body stop obeying, and when do they know?",
    },
    { chapter: chapter_all, title: "Isolation", prompt: "Who notices, and who pulls away?" },
    {
      chapter: chapter_all,
      title: "The Old Self Slips",
      prompt: "What of the person is going, beyond the body?",
    },
    {
      chapter: chapter_all,
      title: "The Failed Cure",
      prompt: "What desperate remedy makes it worse?",
    },
    {
      chapter: chapter_all,
      title: "The New Self",
      prompt: "What are they, now that the change is complete?",
    },
    { chapter: chapter_all, title: "The End", prompt: "Is it destruction, release or acceptance?" },
  ],
};
