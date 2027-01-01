import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_all: Chapter = { title: "Chapter 1" };

const tag_poirot: Tag = {
  name: "Hercule Poirot",
  type: "character",
  description:
    "<p>A detective on his way home. He trusts order, and what people say when they don’t think about it.</p>",
  color: "#9abdef",
};

const tag_ratchett: Tag = {
  name: "Ratchett",
  type: "character",
  description: "<p>A rich traveller with a kindly face, whom Poirot dislikes on sight.</p>",
  color: "#ef9a9a",
};

const tag_hubbard: Tag = {
  name: "Mrs Hubbard",
  type: "character",
  description: "<p>She talks without end, mostly about her daughter.</p>",
  color: "#efd59a",
};

const tag_debenham: Tag = {
  name: "Mary Debenham",
  type: "character",
  description: "<p>A governess on her way from Baghdad. She is calm, except once.</p>",
  color: "#9aef9a",
};

const tag_arbuthnot: Tag = {
  name: "Colonel Arbuthnot",
  type: "character",
  description: "<p>An officer on leave from India, who believes in trial by jury.</p>",
  color: "#9aefd9",
};

const tag_dragomiroff: Tag = {
  name: "Princess Dragomiroff",
  type: "character",
  description: "<p>Old, rich and frail, with a will that nobody bends.</p>",
  color: "#d99aef",
};

const tag_macqueen: Tag = {
  name: "Hector MacQueen",
  type: "character",
  description: "<p>Ratchett’s secretary, who says that he hardly knew him.</p>",
  color: "#efb99a",
};

const tag_andrenyi: Tag = {
  name: "Countess Andrenyi",
  type: "character",
  description:
    "<p>Young, and travelling with her husband. There is a spot of grease on her passport.</p>",
  color: "#ef9acb",
};

const tag_michel: Tag = {
  name: "Pierre Michel",
  type: "character",
  description: "<p>The conductor of the coach, for many years.</p>",
  color: "#af9aef",
};

const tag_train: Tag = {
  name: "The train",
  type: "location",
  description: "<p>The Orient Express, with one coach that is full in the quiet season.</p>",
};

const tag_armstrong: Tag = {
  name: "The Armstrong case",
  type: "event",
  description:
    "<p>Years ago a small girl, Daisy Armstrong, was kidnapped and killed. The man behind it bought his freedom.</p>",
};

const tag_alibis: Tag = {
  name: "The alibis",
  type: "detail",
  description: "<p>Who vouches for whom. In Intensity, how far they can be relied on.</p>",
};

const tag_justice: Tag = {
  name: "Justice",
  type: "theme",
  description: "<p>Who may judge, when the court has failed?</p>",
};

const scene_s01: Scene = {
  chapter: chapter_all,
  title: "The Closed World",
  precis:
    "<p>The coach is full, which is odd in winter. Strangers of every class and country share it. In the night the train runs into a snowdrift and stays there.</p>",
  notes:
    "<p><b>In the novel:</b> Before he boards, Poirot overhears Mary Debenham and the colonel, who say later that they have only just met. Ratchett asks him for protection, and he refuses.</p><p><b>As structure:</b> Setup. The snow closes the circle: nobody can come or go, so it was one of them. That the coach is full looks like chance here, and is a clue in plain sight.</p>",
  importance: 2,
  tags: [
    { tag: tag_train, intensity: 3, role: "setup" },
    { tag: tag_poirot, intensity: 2, role: "introduced" },
    { tag: tag_ratchett, intensity: 3, role: "introduced" },
    { tag: tag_hubbard, intensity: 2 },
    { tag: tag_debenham, intensity: 2, role: "overheard" },
    { tag: tag_arbuthnot, intensity: 2, role: "overheard" },
    { tag: tag_dragomiroff },
    { tag: tag_michel },
    { tag: tag_alibis },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_all,
  title: "The Crime",
  precis:
    "<p>In the morning Ratchett lies dead in his locked compartment. He has twelve wounds, and no two seem to come from the same hand.</p>",
  notes:
    "<p><b>In the novel:</b> Some of the wounds are deep and some are scratches. The doctor can’t say what kind of person did it.</p><p><b>As structure:</b> Setup, and what disturbs the calm. The wounds are the strangest fact of all. Everyone asks which one person could have made them, and that is the wrong question.</p>",
  importance: 3,
  tags: [
    { tag: tag_ratchett, intensity: 5, role: "killed" },
    { tag: tag_train },
    { tag: tag_michel, intensity: 2, role: "opens the door" },
    { tag: tag_macqueen },
    { tag: tag_alibis },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_all,
  title: "The Detective",
  precis:
    "<p>The director of the railway wants an answer before the police come. Poirot takes the case, with a doctor to help him and nothing but his own eyes.</p>",
  notes:
    "<p><b>In the novel:</b> No laboratory, no records and no way to check a name. He has the passports, the luggage and what people tell him.</p><p><b>As structure:</b> Setup, with the decision after which there is no way back. Poirot has been there from the first page. This beat is where he begins to act as the detective.</p>",
  importance: 2,
  tags: [
    { tag: tag_poirot, intensity: 4, role: "takes the case" },
    { tag: tag_train, intensity: 2 },
    { tag: tag_ratchett, role: "mentioned" },
    { tag: tag_justice, role: "setup" },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_all,
  title: "Suspects and Clues",
  precis:
    "<p>Poirot makes the letters on a burnt scrap of paper show once more: the name of Daisy Armstrong. Ratchett was Cassetti, who had her killed. Then the passengers are questioned, one by one.</p>",
  notes:
    "<p><b>In the novel:</b> There are too many clues: a fine handkerchief with an H, a pipe cleaner, and a woman in a scarlet kimono. Each one points to somebody else.</p><p><b>As structure:</b> Confrontation, with the first obstacles. The scrap gives a motive to anyone who loved that family. Each passenger says that they have no tie to it.</p>",
  importance: 3,
  tags: [
    { tag: tag_poirot, intensity: 4 },
    { tag: tag_armstrong, intensity: 4, role: "revealed" },
    { tag: tag_ratchett, intensity: 3, role: "his real name" },
    { tag: tag_macqueen, intensity: 3, role: "questioned" },
    { tag: tag_hubbard, intensity: 3, role: "questioned" },
    { tag: tag_debenham, intensity: 3, role: "questioned" },
    { tag: tag_arbuthnot, intensity: 3, role: "questioned" },
    { tag: tag_dragomiroff, intensity: 3, role: "questioned" },
    { tag: tag_andrenyi, intensity: 2, role: "questioned" },
    { tag: tag_michel, intensity: 3, role: "questioned" },
    { tag: tag_alibis, intensity: 3 },
    { tag: tag_justice, intensity: 2 },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_all,
  title: "The False Lead",
  precis:
    "<p>Mrs Hubbard swears that a man was in her compartment. A second conductor’s uniform turns up, while the conductor still wears his own. So a stranger came aboard and has gone.</p>",
  notes:
    "<p><b>In the novel:</b> The uniform lies in a maid’s bag. The scarlet kimono lies in Poirot’s own, like a challenge.</p><p><b>As structure:</b> Confrontation. This trail was laid on purpose, by people who mislead the detective together. It answers everything but one thing: where did the stranger go, in that snow?</p>",
  importance: 2,
  tags: [
    { tag: tag_poirot, intensity: 3 },
    { tag: tag_hubbard, intensity: 4, role: "sends him after a stranger" },
    { tag: tag_michel, intensity: 2, role: "his uniform copied" },
    { tag: tag_train, intensity: 2 },
    { tag: tag_alibis, intensity: 4 },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_all,
  title: "The Setback",
  precis:
    "<p>Whoever Poirot suspects, somebody vouches for them, and it is always somebody who couldn’t know them. Everyone has an alibi, so nobody can have done it.</p>",
  notes:
    "<p><b>In the novel:</b> The colonel sat with the secretary. The conductor was seen in his place. An Englishman and an Italian shared a room and watched each other.</p><p><b>As structure:</b> Confrontation, where success looks impossible. Read for the first time, the alibis clear the passengers. They come from people who have nothing in common, and that makes them strong.</p>",
  importance: 2,
  tags: [
    { tag: tag_poirot, intensity: 3, role: "stuck" },
    { tag: tag_arbuthnot, intensity: 3, role: "vouches for MacQueen" },
    { tag: tag_macqueen, intensity: 3, role: "vouches for Arbuthnot" },
    { tag: tag_michel, intensity: 2, role: "vouched for" },
    { tag: tag_debenham, intensity: 2, role: "says nothing" },
    { tag: tag_dragomiroff, intensity: 2 },
    { tag: tag_alibis, intensity: 5, role: "turning point" },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_all,
  title: "The Missing Piece",
  precis:
    "<p>Poirot sits back and thinks. What if nobody lies alone? Twelve wounds by twelve hands, and every alibi given by one who needs one too.</p>",
  notes:
    "<p><b>In the novel:</b> He guesses at who they were. The countess was the sister of Daisy’s mother, Mary Debenham the governess and the princess a godmother. One after another they admit it.</p><p><b>As structure:</b> Resolution begins, as he gathers what he has. No new clue is found. The wounds and the alibis are seen in another way: what cleared each of them is now what ties them together.</p>",
  importance: 3,
  tags: [
    { tag: tag_poirot, intensity: 4, role: "sees it" },
    { tag: tag_andrenyi, intensity: 4, role: "found out" },
    { tag: tag_debenham, intensity: 4, role: "found out" },
    { tag: tag_dragomiroff, intensity: 3, role: "found out" },
    { tag: tag_armstrong, intensity: 4 },
    { tag: tag_alibis, intensity: -4, role: "seen in another way" },
    { tag: tag_justice, intensity: 3 },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_all,
  title: "The Reveal",
  precis:
    "<p>Poirot offers two solutions. In one, a stranger killed Ratchett and left the train. In the other, twelve people carried out the sentence that a court never gave. The director and the doctor choose the first.</p>",
  notes:
    "<p><b>In the novel:</b> Twelve took part, as many as a jury: eleven travellers and the conductor. The countess didn’t, and her husband took her place. Mrs Hubbard, who is Daisy’s grandmother and an actress, offers to take all the blame.</p><p><b>As structure:</b> Resolution. The question of who did it is answered, and another takes its place: what should be done about it? The false lead comes back as a mercy. The alibis are worth nothing now, and nobody minds.</p>",
  importance: 3,
  tags: [
    { tag: tag_poirot, intensity: 5, role: "two solutions" },
    { tag: tag_hubbard, intensity: 5, role: "confesses" },
    { tag: tag_arbuthnot, intensity: 3 },
    { tag: tag_debenham, intensity: 3 },
    { tag: tag_dragomiroff, intensity: 3 },
    { tag: tag_macqueen, intensity: 2 },
    { tag: tag_andrenyi, intensity: 2, role: "took no part" },
    { tag: tag_michel, intensity: 3, role: "one of the twelve" },
    { tag: tag_ratchett, intensity: 2, role: "judged" },
    { tag: tag_armstrong, intensity: 5, role: "payoff" },
    { tag: tag_train },
    { tag: tag_alibis, intensity: -5, role: "payoff" },
    { tag: tag_justice, intensity: 5, role: "payoff" },
  ],
};

export const story: Story = {
  format: 1,
  title: "Murder on the Orient Express",
  synopsis:
    "<p>A man is stabbed on a train that is stuck in the snow. Every passenger has an alibi from a stranger, and a stranger in a uniform has vanished. Poirot finds that the victim had a child killed, and that the strangers knew each other very well.</p>",
  chapters: [chapter_all],
  tags: [
    tag_poirot,
    tag_ratchett,
    tag_hubbard,
    tag_debenham,
    tag_arbuthnot,
    tag_dragomiroff,
    tag_macqueen,
    tag_andrenyi,
    tag_michel,
    tag_train,
    tag_armstrong,
    tag_alibis,
    tag_justice,
  ],
  scenes: [scene_s01, scene_s02, scene_s03, scene_s04, scene_s05, scene_s06, scene_s07, scene_s08],
  notes:
    "<p>This is one reading of Agatha Christie’s novel from 1934, in words of its own. It gives the solution away.</p><p>Its eight scenes are the eight beats of the genre Murder mystery, so that one can look at both side by side. That is a structure and not the order of the book. There the questioning takes up the whole middle, the false lead runs through it, and the detective is present from the start. Each note keeps apart what happens in the novel and what the scene does in the structure.</p><p>Follow “The alibis” in Intensity. They are trusted more and more up to The Setback. In The Missing Piece the same statements mean the opposite, and nothing in them has changed.</p>",
  guide: "three-acts",
};
