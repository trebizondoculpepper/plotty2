import type { Template } from "../model/template.ts";

const chapter_day = { title: "Day" };
const chapter_night = { title: "Night" };

export const template: Template = {
  name: "Trial play",
  group: "structure",
  place: 20,
  guide: "story-circle",
  icon: "🎪",
  description: "Two acts, of which the second is dark.",
  chapters: [chapter_day, chapter_night],
  scenes: [
    { chapter: chapter_day, title: "Noon", prompt: "Who is out in the sun?" },
    { chapter: chapter_day, title: "Dusk", prompt: "What do they not see coming?" },
    { chapter: chapter_night, title: "Midnight", prompt: "Who lights a lamp?" },
  ],
};
