import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_sent: Chapter = {
  title: "Sent",
  notes: "<p>Hook to Pinch 1. She carries out orders.</p>",
};

const chapter_trade: Chapter = {
  title: "Something for Something",
  notes: "<p>Midpoint and Pinch 2. She begins to act.</p>",
};

const chapter_alone: Chapter = { title: "By Herself", notes: "<p>Plot Turn 2 and Resolution.</p>" };

const tag_clarice: Tag = {
  name: "Clarice Starling",
  type: "character",
  description:
    "<p>She is still in training at the FBI, and comes from a poor place that she doesn’t talk about.</p>",
  color: "#9abdef",
};

const tag_lecter: Tag = {
  name: "Hannibal Lecter",
  type: "character",
  description: "<p>A psychiatrist behind glass. He is polite, and has killed and eaten people.</p>",
  color: "#ef9a9a",
};

const tag_crawford: Tag = {
  name: "Jack Crawford",
  type: "character",
  description: "<p>He leads the hunt, and doesn’t tell Clarice all that he should.</p>",
  color: "#9aef9a",
};

const tag_chilton: Tag = {
  name: "Dr Chilton",
  type: "character",
  description: "<p>He runs the asylum, and wants to be famous.</p>",
  color: "#efd59a",
};

const tag_gumb: Tag = {
  name: "Jame Gumb",
  type: "character",
  description: "<p>The man whom the papers call Buffalo Bill.</p>",
  color: "#d99aef",
};

const tag_catherine: Tag = {
  name: "Catherine Martin",
  type: "character",
  description: "<p>The daughter of a senator. She has been taken, and doesn’t give up.</p>",
  color: "#9aefd9",
};

const tag_asylum: Tag = {
  name: "The asylum",
  type: "location",
  description: "<p>The last cell is Lecter’s.</p>",
};

const tag_cellar: Tag = {
  name: "The cellar",
  type: "location",
  description: "<p>A dry well, and many rooms without light.</p>",
};

const tag_moth: Tag = {
  name: "The moth",
  type: "detail",
  icon: "🦋",
  description: "<p>It has a mark like a skull, and comes from far away.</p>",
};

const tag_own: Tag = {
  name: "Clarice’s own judgement",
  type: "emotion",
  description: "<p>How much she relies on what she sees herself.</p>",
};

const tag_lambs: Tag = {
  name: "The lambs",
  type: "emotion",
  description: "<p>The fear from her childhood. It is loud when somebody can’t be saved.</p>",
};

const tag_looked: Tag = {
  name: "Being looked at",
  type: "theme",
  description: "<p>Men stare at Clarice wherever she goes. Who sees, and who is only seen?</p>",
};

const scene_s01: Scene = {
  chapter: chapter_sent,
  title: "An errand",
  precis:
    "<p>Crawford calls Clarice from her training run. She is to put a few questions to Lecter. He says that it is only for a survey.</p>",
  notes:
    "<p>Hook. She is good, eager and alone, and is sent without being told what for. At the end she will be the opposite of someone who is sent.</p>",
  importance: 3,
  tags: [
    { tag: tag_clarice, intensity: 3, role: "introduced" },
    { tag: tag_crawford, intensity: 3 },
    { tag: tag_own, intensity: -3, role: "setup" },
    { tag: tag_looked, role: "setup" },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_sent,
  title: "Behind the glass",
  precis:
    "<p>Lecter reads her shoes, her accent and her hopes, and sends her away. When a prisoner insults her he calls her back, and gives her a riddle.</p>",
  notes:
    "<p>Hook. He sees her better than anyone has. It is an insult, and the first help she gets.</p>",
  importance: 3,
  tags: [
    { tag: tag_clarice, intensity: 4 },
    { tag: tag_lecter, intensity: 5, role: "introduced" },
    { tag: tag_chilton, intensity: 2 },
    { tag: tag_asylum },
    { tag: tag_own, intensity: -2 },
    { tag: tag_lambs, intensity: 2 },
    { tag: tag_looked },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_sent,
  title: "The head in the jar",
  precis:
    "<p>The riddle leads her to a storeroom that nobody has opened for ten years. She creeps in under the door, by herself.</p>",
  notes:
    "<p>Plot Turn 1. It sets the story going. Lecter knows something about the man whom they are hunting, and will talk to her.</p>",
  importance: 2,
  tags: [
    { tag: tag_clarice, intensity: 4 },
    { tag: tag_lecter, role: "mentioned" },
    { tag: tag_own, intensity: -1 },
    { tag: tag_lambs, intensity: 2 },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_sent,
  title: "A room full of policemen",
  precis:
    "<p>Another victim is found. In a small town Clarice asks the men to leave the room, kindly and firmly. Something is stuck in the dead woman’s throat.</p>",
  notes: "<p>Plot Turn 1, second half. Crawford takes her along, and she sees what he doesn’t.</p>",
  importance: 2,
  tags: [
    { tag: tag_clarice, intensity: 4 },
    { tag: tag_crawford, intensity: 2 },
    { tag: tag_moth, role: "setup" },
    { tag: tag_own, intensity: 0 },
    { tag: tag_lambs, intensity: 3 },
    { tag: tag_looked },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_sent,
  title: "Catherine is taken",
  precis:
    "<p>A man with his arm in plaster can’t get a chair into his van. Catherine helps him.</p>",
  notes: "<p>Pinch 1. There is somebody alive now, and a few days’ time.</p>",
  importance: 3,
  tags: [
    { tag: tag_catherine, intensity: 3, role: "taken" },
    { tag: tag_gumb, intensity: 3, role: "introduced" },
    { tag: tag_lambs, intensity: 3 },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_sent,
  title: "An offer that isn’t real",
  precis:
    "<p>Crawford has Clarice offer Lecter a cell with a view, in the senator’s name. The senator knows nothing of it.</p>",
  notes:
    "<p>Pinch 1. She lies on orders. It is the last time that she only does as she is told.</p>",
  importance: 2,
  tags: [
    { tag: tag_clarice, intensity: 2, role: "lies on orders" },
    { tag: tag_crawford, intensity: 3 },
    { tag: tag_lecter, intensity: 3 },
    { tag: tag_asylum },
    { tag: tag_own, intensity: -2 },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_trade,
  title: "Something for something",
  precis:
    "<p>Lecter wants her memories in return for what he knows. She tells him how her father was killed when she was ten. He tells her what the man they seek wants to become.</p>",
  notes:
    "<p>Midpoint begins. She gives something of her own, against Crawford’s advice, and leads the talk herself.</p>",
  importance: 3,
  tags: [
    { tag: tag_clarice, intensity: 4 },
    { tag: tag_lecter, intensity: 4 },
    { tag: tag_asylum },
    { tag: tag_own, intensity: 2 },
    { tag: tag_lambs, intensity: 3 },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_trade,
  title: "Chilton has been listening",
  precis:
    "<p>Chilton tells Lecter that the offer was false, and makes one of his own to become famous. Lecter is flown to the senator, and gives her a wrong name.</p>",
  notes: "<p>Pinch 2 is being prepared. A vain man takes the case out of Clarice’s hands.</p>",
  importance: 2,
  tags: [
    { tag: tag_chilton, intensity: 5, role: "takes over" },
    { tag: tag_lecter, intensity: 3 },
    { tag: tag_catherine, role: "mentioned" },
    { tag: tag_own, intensity: 1 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_trade,
  title: "The screaming of the lambs",
  precis:
    "<p>Clarice goes to Lecter without leave. He says that we want what we see every day. She tells him of the farm, and of the one lamb that she tried to carry away.</p>",
  notes:
    "<p>Midpoint. From here she acts for a reason of her own, and knows it: if Catherine lives, the lambs may be silent.</p>",
  importance: 3,
  tags: [
    { tag: tag_clarice, intensity: 5, role: "goes without leave" },
    { tag: tag_lecter, intensity: 4 },
    { tag: tag_own, intensity: 3 },
    { tag: tag_lambs, intensity: 5, role: "turning point" },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_trade,
  title: "Lecter is gone",
  precis:
    "<p>With a piece of a pen he opens his handcuffs. He leaves in an ambulance, behind another man’s face.</p>",
  notes: "<p>Pinch 2. The only one who could help is free. There is nobody left to ask.</p>",
  importance: 3,
  tags: [
    { tag: tag_lecter, intensity: 5, role: "escapes" },
    { tag: tag_own, intensity: 2 },
    { tag: tag_lambs, intensity: 4 },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_trade,
  title: "Off the case",
  precis:
    "<p>Crawford can’t protect her from the senator’s anger. Clarice sits with the files at night, and with what Lecter wrote on the map.</p>",
  notes: "<p>Pinch 2. All that she has left is what she can think of herself.</p>",
  importance: 2,
  tags: [
    { tag: tag_clarice, intensity: 3 },
    { tag: tag_crawford, intensity: 2 },
    { tag: tag_lecter, role: "in his notes" },
    { tag: tag_own, intensity: 3 },
    { tag: tag_lambs, intensity: 4 },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_alone,
  title: "He knew her",
  precis:
    "<p>The first victim was found third, since he had hidden her with care. He knew her. We want what we see every day.</p>",
  notes:
    "<p>Plot Turn 2. She has the last thing that she needs. The clue is Lecter’s and the thought is hers.</p>",
  importance: 3,
  tags: [
    { tag: tag_clarice, intensity: 4, role: "works it out" },
    { tag: tag_own, intensity: 4 },
    { tag: tag_lambs, intensity: 3 },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_alone,
  title: "A sewing room",
  precis:
    "<p>In the first victim’s home Clarice sees a dress with patches in it, and understands what he is making. Crawford is on a plane already, on the way to an empty house.</p>",
  notes:
    "<p>Plot Turn 2, second half. She tells him. He thanks her, and thinks that he has it solved.</p>",
  importance: 2,
  tags: [
    { tag: tag_clarice, intensity: 4 },
    { tag: tag_crawford, intensity: 2, role: "on the wrong trail" },
    { tag: tag_own, intensity: 5 },
    { tag: tag_looked },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_alone,
  title: "The dog at the edge",
  precis:
    "<p>Down in the well Catherine lures the man’s small dog, so that she has something that he loves.</p>",
  notes:
    "<p>It belongs to no point of Clarice’s. Catherine isn’t only waiting to be saved, and the time is nearly up.</p>",
  tags: [
    { tag: tag_catherine, intensity: 5, role: "fights back" },
    { tag: tag_gumb, intensity: 2 },
    { tag: tag_cellar },
    { tag: tag_lambs, intensity: 4 },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_alone,
  title: "Two doorbells",
  precis:
    "<p>The police ring at one house, and at another a man opens to Clarice. He looks for a card. A moth settles on a reel of thread.</p>",
  notes:
    "<p>Resolution begins. We learn with her, and a second before her, that she is the one who has come to the right door.</p>",
  importance: 3,
  tags: [
    { tag: tag_clarice, intensity: 3 },
    { tag: tag_gumb, intensity: 4 },
    { tag: tag_crawford },
    { tag: tag_moth, role: "payoff" },
    { tag: tag_own, intensity: 5 },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_alone,
  title: "In the dark",
  precis:
    "<p>Gumb puts out the light and watches her through goggles, close enough to touch. She hears him cock his gun, and turns.</p>",
  notes:
    "<p>Resolution. All through the film she is looked at. Now it is her own ear that saves her, and Catherine.</p>",
  importance: 3,
  tags: [
    { tag: tag_clarice, intensity: 5, role: "saves her" },
    { tag: tag_gumb, intensity: 4, role: "killed" },
    { tag: tag_catherine, intensity: 2, role: "saved" },
    { tag: tag_cellar },
    { tag: tag_own, intensity: 5, role: "payoff" },
    { tag: tag_lambs, intensity: 2 },
    { tag: tag_looked, role: "payoff" },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_alone,
  title: "A call at the party",
  precis:
    "<p>Clarice gets her badge, and Crawford shakes her hand. Lecter rings to ask whether the lambs have stopped. He is following Chilton, and hopes to have him for dinner.</p>",
  notes:
    "<p>Resolution. It mirrors the hook: she isn’t a trainee any more. His question is left without an answer.</p>",
  importance: 3,
  tags: [
    { tag: tag_clarice, intensity: 3 },
    { tag: tag_crawford },
    { tag: tag_lecter, intensity: 4 },
    { tag: tag_chilton },
    { tag: tag_own, intensity: 5 },
    { tag: tag_lambs, intensity: 1, role: "payoff" },
  ],
};

export const story: Story = {
  format: 1,
  title: "The Silence of the Lambs",
  synopsis:
    "<p>A trainee is sent to a brilliant murderer to win his help against another. He gives her clues, and wants her memories for them. While the experts follow the wrong trail, she works out the right one by herself.</p>",
  chapters: [chapter_sent, chapter_trade, chapter_alone],
  tags: [
    tag_clarice,
    tag_lecter,
    tag_crawford,
    tag_chilton,
    tag_gumb,
    tag_catherine,
    tag_asylum,
    tag_cellar,
    tag_moth,
    tag_own,
    tag_lambs,
    tag_looked,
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
  ],
  notes:
    "<p>This is one reading of the film from 1991, in words of its own. It leaves the violence at a distance. The film’s picture of its murderer has been criticised as harmful to trans people, although it says that he isn’t one.</p><p>The notes of each scene say where it stands in Dan Wells’s seven points. Until the Midpoint Clarice does what others tell her to. From then on she follows what she has worked out. So the points follow her, and not the hunt.</p><p>In Intensity, “Clarice’s own judgement” rises, and “The lambs” shows how near her old fear is.</p>",
  guide: "seven-points",
};
