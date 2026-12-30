import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_household: Chapter = {
  title: "Household",
};

const chapter_ball: Chapter = {
  title: "The Ball",
};

const chapter_aftermath: Chapter = {
  title: "Aftermath",
};

const tag_cinders: Tag = {
  name: "Cinders",
  type: "character",
  color: "#9abdef",
};

const tag_grizelda: Tag = {
  name: "Grizelda",
  type: "character",
  color: "#f4bddd",
};

const tag_crudella: Tag = {
  name: "Crudella",
  type: "character",
  color: "#f4bdbd",
};

const tag_desmond: Tag = {
  name: "Desmond",
  type: "character",
  color: "#bdf4e7",
};

const tag_desdemona: Tag = {
  name: "Desdemona",
  type: "character",
  color: "#e7bdf4",
};

const tag_cindersHope: Tag = {
  name: "Cinders’ hope",
  type: "emotion",
};

const tag_crudellaControl: Tag = {
  name: "Crudella’s control",
  type: "emotion",
  color: "#cbbdf4",
};

const tag_desdemonaApproval: Tag = {
  name: "Desdemona’s approval",
  type: "emotion",
  color: "#f4d1bd",
};

const tag_glassSlipper: Tag = {
  name: "Glass slipper",
  type: "thing",
  icon: "👠",
};

const tag_stepfamilyCruelty: Tag = {
  name: "Stepfamily cruelty",
  type: "theme",
  color: "#f4bdbd",
};

const tag_desmondSearchForABride: Tag = {
  name: "Desmond’s search for a bride",
  type: "theme",
  color: "#bdf4e7",
};

const tag_desdemonaSearchForASuitableMatch: Tag = {
  name: "Desdemona’s search for a suitable match",
  type: "theme",
};

const scene_s01: Scene = {
  chapter: chapter_household,
  title: "Cinders scrubs the floors",
  tags: [
    { tag: tag_cinders, intensity: 3, role: "emotion goes down" },
    { tag: tag_stepfamilyCruelty, intensity: 2, role: "setup" },
    { tag: tag_cindersHope, intensity: -2 },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_household,
  title: "Cinders complains about the travertine tiles",
};

const scene_s03: Scene = {
  chapter: chapter_household,
  title: "The ugly sisters receive an invitation",
  tags: [{ tag: tag_cindersHope }],
};

const scene_s04: Scene = {
  chapter: chapter_household,
  title: "Crudella forbids the ball",
  tags: [
    { tag: tag_crudella, intensity: 4, role: "emotion goes up" },
    { tag: tag_stepfamilyCruelty, intensity: 4 },
    { tag: tag_crudellaControl, intensity: 3 },
    { tag: tag_cinders, intensity: 2 },
    { tag: tag_cindersHope, intensity: -4 },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_household,
  title: "Desdemona pressures Desmond to choose a bride",
  tags: [
    { tag: tag_desdemona, intensity: 4, role: "emotion goes up" },
    { tag: tag_desdemonaSearchForASuitableMatch, intensity: 3, role: "setup" },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_household,
  title: "Desmond complains about the endless balls",
  tags: [
    { tag: tag_desmond, intensity: 3, role: "emotion goes down" },
    { tag: tag_desmondSearchForABride, role: "setup" },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_household,
  title: "Queen Desdemona complains about her lazy son",
};

const scene_s08: Scene = {
  chapter: chapter_household,
  title: "The fairy godmother’s magic",
  tags: [
    { tag: tag_cinders, intensity: 4, role: "emotion goes up" },
    { tag: tag_glassSlipper, role: "setup" },
    { tag: tag_cindersHope, intensity: 3 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_household,
  title: "Cindy has a dress. Cindy has shoes. Cindy has a carriage.",
};

const scene_s10: Scene = {
  chapter: chapter_household,
  title: "Cindy sings about her hopes and dreams.",
};

const scene_s11: Scene = {
  chapter: chapter_household,
  title: "Desmond sings about his struggles while eating caviar",
};

const scene_s12: Scene = {
  chapter: chapter_ball,
  title: "Cinders arrives at the ball",
  tags: [
    { tag: tag_glassSlipper },
    { tag: tag_stepfamilyCruelty },
    { tag: tag_desmondSearchForABride, intensity: 2 },
    { tag: tag_desdemonaSearchForASuitableMatch, intensity: 2 },
    { tag: tag_cinders, intensity: 4 },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_ball,
  title: "Everyone admires Cinders",
};

const scene_s14: Scene = {
  chapter: chapter_ball,
  title: "Cinders is not used to crowds or finery",
};

const scene_s15: Scene = {
  chapter: chapter_ball,
  title: "She tries to escape",
};

const scene_s16: Scene = {
  chapter: chapter_ball,
  title: "Desdemona scrutinizes Cinders from across the room",
  tags: [
    { tag: tag_desdemona, intensity: 2, role: "confidence goes down" },
    { tag: tag_desdemonaSearchForASuitableMatch, intensity: 4 },
    { tag: tag_desdemonaApproval, intensity: -3 },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_ball,
  title: "Desmond advances towards Cinders.",
};

const scene_s18: Scene = {
  chapter: chapter_ball,
  title: "Cinders and Des dance",
  tags: [
    { tag: tag_cinders, intensity: 4 },
    { tag: tag_desmond, intensity: 4 },
    { tag: tag_cindersHope, intensity: 4 },
    { tag: tag_desmondSearchForABride, intensity: 4 },
  ],
};

const scene_s19: Scene = {
  chapter: chapter_ball,
  title: "Midnight strikes, the slipper is left behind",
  tags: [
    { tag: tag_glassSlipper, intensity: 4 },
    { tag: tag_cinders, intensity: 4 },
    { tag: tag_cindersHope, intensity: -3 },
  ],
};

const scene_s20: Scene = {
  chapter: chapter_ball,
  title: "The carriage deteriorates into pumpkin mush. She has to walk.",
};

const scene_s21: Scene = {
  chapter: chapter_ball,
  title: "The dress degrades into leaf litter; good job she wore sturdy pants.",
};

const scene_s22: Scene = {
  chapter: chapter_ball,
  title: "The shoes crumble to ashes. Good job she’s nearly home.",
};

const scene_s23: Scene = {
  chapter: chapter_ball,
  title: "Desmond mopes.",
};

const scene_s24: Scene = {
  chapter: chapter_ball,
  title: "Queen Desdemona presents portraits of bride options",
  tags: [
    { tag: tag_desdemona, intensity: 3 },
    { tag: tag_desdemonaSearchForASuitableMatch, intensity: 3 },
  ],
};

const scene_s25: Scene = {
  chapter: chapter_ball,
  title: "Desmond can’t choose. There’s one missing. Where’s Cinders…?",
  tags: [{ tag: tag_desmondSearchForABride, intensity: 3 }],
};

const scene_s26: Scene = {
  chapter: chapter_ball,
  title: "Cinders didn’t leave a portrait so she’s out of the race.",
};

const scene_s27: Scene = {
  chapter: chapter_ball,
  title: "Des won’t accept this and vows to find Cinders.",
  tags: [
    { tag: tag_desmond, intensity: 5 },
    { tag: tag_desmondSearchForABride, intensity: 4 },
  ],
};

const scene_s28: Scene = {
  chapter: chapter_ball,
  title: "Cinders is back, but everything has changed",
};

const scene_s29: Scene = {
  chapter: chapter_aftermath,
  title: "The prince’s men take the slipper house to house",
  tags: [{ tag: tag_glassSlipper, intensity: 3 }],
};

const scene_s30: Scene = {
  chapter: chapter_aftermath,
  title: "Crudella locks Cinders in the outhouse",
  tags: [
    { tag: tag_cinders, intensity: 2 },
    { tag: tag_crudella, intensity: 5 },
    { tag: tag_stepfamilyCruelty, intensity: 5 },
    { tag: tag_crudellaControl, intensity: 5 },
    { tag: tag_cindersHope, intensity: -5 },
  ],
};

const scene_s31: Scene = {
  chapter: chapter_aftermath,
  title: "Grizelda and Crudella force the slipper",
  tags: [
    { tag: tag_grizelda, intensity: 3, role: "emotion goes down" },
    { tag: tag_stepfamilyCruelty, intensity: 4 },
    { tag: tag_crudella, intensity: 3 },
    { tag: tag_glassSlipper, intensity: 3 },
  ],
};

const scene_s32: Scene = {
  chapter: chapter_aftermath,
  title: "Cinders busts out of the outhouse",
};

const scene_s33: Scene = {
  chapter: chapter_aftermath,
  title: "She’s a mess but must try on the slipper",
};

const scene_s34: Scene = {
  chapter: chapter_aftermath,
  title: "The slipper fits Cinders",
  tags: [
    { tag: tag_glassSlipper, intensity: 5, role: "payoff" },
    { tag: tag_stepfamilyCruelty, intensity: 2, role: "payoff" },
    { tag: tag_desmondSearchForABride, intensity: 5, role: "payoff" },
    { tag: tag_crudellaControl, intensity: -3 },
    { tag: tag_cinders, intensity: 5 },
    { tag: tag_cindersHope, intensity: 4 },
  ],
};

const scene_s35: Scene = {
  chapter: chapter_aftermath,
  title: "Cinders is taken to the palace; cleaned up",
};

const scene_s36: Scene = {
  chapter: chapter_aftermath,
  title: "Desdemona gives her blessing",
  tags: [
    { tag: tag_desdemona, intensity: 5, role: "approval goes up" },
    { tag: tag_desdemonaSearchForASuitableMatch, intensity: 5, role: "payoff" },
    { tag: tag_desdemonaApproval, intensity: 3 },
  ],
};

const scene_s37: Scene = {
  chapter: chapter_aftermath,
  title: "Cinders and Desmond marry",
  tags: [
    { tag: tag_cinders, intensity: 5, role: "emotion goes up" },
    { tag: tag_cindersHope, intensity: 5 },
    { tag: tag_desmond, intensity: 4 },
  ],
  importance: 3,
};

const scene_s38: Scene = {
  chapter: chapter_aftermath,
  title: "The ugly sisters find ugly husbands and have ugly children",
};

const scene_s39: Scene = {
  chapter: chapter_aftermath,
  title: "The ugly people brag of their high connections",
};

const scene_s40: Scene = {
  chapter: chapter_aftermath,
  title: "But are not welcome in the palace.",
};

const scene_s41: Scene = {
  chapter: chapter_aftermath,
  title: "Basically the end.",
  color: "#cbdc8f",
};

const scene_s42: Scene = {
  title: "A mysterious onion arrives",
};

const scene_s43: Scene = {
  title: "They run out of toilet paper",
};

const scene_s44: Scene = {
  title: "Everybody wants noodles",
};

export const story: Story = {
  format: 1,
  title: "Cinderella",
  chapters: [chapter_household, chapter_ball, chapter_aftermath],
  tags: [
    tag_cinders,
    tag_grizelda,
    tag_crudella,
    tag_desmond,
    tag_desdemona,
    tag_cindersHope,
    tag_crudellaControl,
    tag_desdemonaApproval,
    tag_glassSlipper,
    tag_stepfamilyCruelty,
    tag_desmondSearchForABride,
    tag_desdemonaSearchForASuitableMatch,
  ],
  scenes: [
    scene_s01,
    scene_s02,
    scene_s03,
    scene_s04,
    scene_s05,
    scene_s06,
    scene_s07,
    scene_s08,
    scene_s09,
    scene_s10,
    scene_s11,
    scene_s12,
    scene_s13,
    scene_s14,
    scene_s15,
    scene_s16,
    scene_s17,
    scene_s18,
    scene_s19,
    scene_s20,
    scene_s21,
    scene_s22,
    scene_s23,
    scene_s24,
    scene_s25,
    scene_s26,
    scene_s27,
    scene_s28,
    scene_s29,
    scene_s30,
    scene_s31,
    scene_s32,
    scene_s33,
    scene_s34,
    scene_s35,
    scene_s36,
    scene_s37,
    scene_s38,
    scene_s39,
    scene_s40,
    scene_s41,
    scene_s42,
    scene_s43,
    scene_s44,
  ],
  guide: "story-circle",
};
