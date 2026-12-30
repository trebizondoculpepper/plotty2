import type { Chapter, Scene, Story, Tag } from "plotty";

const chapter_first: Chapter = {
  title: "First Impressions",
  notes:
    "<p>Volume I, chapters 1 to 23. Hook, Plot Turn 1 and Pinch 1. She judges, and is sure of it.</p>",
};

const chapter_letter: Chapter = {
  title: "The Letter",
  notes: "<p>Volume II, chapters 24 to 42. The Midpoint. She finds that she was wrong.</p>",
};

const chapter_deeds: Chapter = {
  title: "What He Did",
  notes:
    "<p>Volume III, chapters 43 to 61. Pinch 2, Plot Turn 2 and Resolution. She learns who he is from what he does.</p>",
};

const tag_elizabeth: Tag = {
  name: "Elizabeth Bennet",
  type: "character",
  description:
    "<p>The second of five daughters. She is quick, funny, and proud of how well she sees through people.</p>",
  color: "#9abdef",
};

const tag_darcy: Tag = {
  name: "Mr Darcy",
  type: "character",
  description: "<p>Rich, shy and haughty. He says what he thinks, and too late what he feels.</p>",
  color: "#ef9a9a",
};

const tag_jane: Tag = {
  name: "Jane Bennet",
  type: "character",
  description:
    "<p>Elizabeth’s elder sister, who thinks well of everybody and shows too little of what she feels.</p>",
  color: "#9aef9a",
};

const tag_bingley: Tag = {
  name: "Mr Bingley",
  type: "character",
  description:
    "<p>The new tenant of Netherfield. He is friendly, and lets others decide for him.</p>",
  color: "#efd59a",
};

const tag_wickham: Tag = {
  name: "Mr Wickham",
  type: "character",
  description: "<p>An officer whom everyone likes at once.</p>",
  color: "#d99aef",
};

const tag_lydia: Tag = {
  name: "Lydia Bennet",
  type: "character",
  description: "<p>The youngest sister. She is fifteen, and nobody stops her.</p>",
  color: "#efb99a",
};

const tag_collins: Tag = {
  name: "Mr Collins",
  type: "character",
  description:
    "<p>A clergyman who will inherit the house of the Bennets. He admires Lady Catherine.</p>",
  color: "#cfcfcf",
};

const tag_charlotte: Tag = {
  name: "Charlotte Lucas",
  type: "character",
  description: "<p>Elizabeth’s friend, who is twenty-seven and has no illusions.</p>",
  color: "#9aefd9",
};

const tag_catherine: Tag = {
  name: "Lady Catherine",
  type: "character",
  description: "<p>Darcy’s aunt. She is used to being obeyed.</p>",
  color: "#af9aef",
};

const tag_father: Tag = {
  name: "Mr Bennet",
  type: "character",
  description: "<p>He laughs at his family from his library, and does nothing.</p>",
  color: "#e8ef9a",
};

const tag_longbourn: Tag = {
  name: "Longbourn",
  type: "location",
  description: "<p>The home of the Bennets, for as long as the father lives.</p>",
};

const tag_netherfield: Tag = {
  name: "Netherfield",
  type: "location",
  description: "<p>The large house in the neighbourhood that Bingley rents.</p>",
};

const tag_kent: Tag = {
  name: "Rosings and Hunsford",
  type: "location",
  description: "<p>Lady Catherine’s house, and the parsonage beside it.</p>",
};

const tag_pemberley: Tag = {
  name: "Pemberley",
  type: "location",
  description: "<p>Darcy’s house, which shows more of him than he does.</p>",
};

const tag_note: Tag = {
  name: "The letter",
  type: "detail",
  icon: "💌",
  description: "<p>What Darcy answers to her charges. She knows it nearly by heart in the end.</p>",
};

const tag_sure: Tag = {
  name: "Sure of her first impression",
  type: "emotion",
  description: "<p>Elizabeth’s. It is strongest just before it breaks.</p>",
};

const tag_regard: Tag = {
  name: "Regard for Darcy",
  type: "emotion",
  description: "<p>Elizabeth’s. It begins far below zero.</p>",
};

const tag_money: Tag = {
  name: "Marriage and money",
  type: "theme",
  description: "<p>A daughter without a fortune needs a husband. What may she ask of him?</p>",
};

const tag_face: Tag = {
  name: "A good name",
  type: "theme",
  description: "<p>One mistake of one sister can ruin all five.</p>",
};

const scene_s01: Scene = {
  chapter: chapter_first,
  title: "Tolerable, but not handsome enough",
  precis:
    "<p>At the ball in Meryton Darcy says that Elizabeth isn’t handsome enough to tempt him, and she hears it. She tells it to all her friends as a joke.</p>",
  notes:
    "<p>Hook. She laughs, and has made up her mind about him. At the end she will have to take back what everyone has learned from her.</p><p>Chapter 3 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_elizabeth, intensity: 4, role: "introduced" },
    { tag: tag_darcy, intensity: 4, role: "introduced" },
    { tag: tag_jane, intensity: 2, role: "introduced" },
    { tag: tag_bingley, intensity: 3, role: "introduced" },
    { tag: tag_sure, intensity: 3, role: "setup" },
    { tag: tag_regard, intensity: -2, role: "setup" },
  ],
};

const scene_s02: Scene = {
  chapter: chapter_first,
  title: "Three miles through the mud",
  precis:
    "<p>Jane falls ill at Netherfield. Elizabeth walks there to nurse her, and argues with Darcy in the evenings. He begins to feel that she is dangerous to him.</p>",
  notes:
    "<p>It stands for no point here. One could also see Plot Turn 1 in it, since it brings the two under one roof.</p><p>Chapters 7 to 12 of the novel.</p>",
  importance: 1,
  tags: [
    { tag: tag_elizabeth, intensity: 4 },
    { tag: tag_darcy, intensity: 3, role: "begins to care" },
    { tag: tag_jane, intensity: 2, role: "falls ill" },
    { tag: tag_bingley, intensity: 2 },
    { tag: tag_netherfield },
    { tag: tag_sure, intensity: 3 },
    { tag: tag_regard, intensity: -2 },
  ],
};

const scene_s03: Scene = {
  chapter: chapter_first,
  title: "What Wickham says",
  precis:
    "<p>Darcy and Wickham meet in the street, and both change colour. Wickham tells Elizabeth that Darcy cheated him of a living which had been promised to him.</p>",
  notes:
    "<p>Plot Turn 1. A dislike becomes a conviction. She doesn’t ask why a stranger tells her this at their first talk.</p><p>Chapters 15, 16 of the novel.</p>",
  importance: 3,
  tags: [
    { tag: tag_wickham, intensity: 5, role: "introduced" },
    { tag: tag_elizabeth, intensity: 4, role: "believes him" },
    { tag: tag_darcy, intensity: 2, role: "accused" },
    { tag: tag_sure, intensity: 4 },
    { tag: tag_regard, intensity: -4 },
    { tag: tag_collins, role: "introduced" },
  ],
};

const scene_s04: Scene = {
  chapter: chapter_first,
  title: "The ball at Netherfield",
  precis:
    "<p>Wickham stays away. Elizabeth has to dance with Darcy, and asks him about Wickham. Then her mother, a sister and Mr Collins make fools of themselves, one after the other.</p>",
  notes:
    "<p>It stands for no point. It prepares two of them: Darcy sees her family, and Bingley will soon be gone.</p><p>Chapter 18 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_elizabeth, intensity: 4 },
    { tag: tag_darcy, intensity: 3 },
    { tag: tag_collins, intensity: 3 },
    { tag: tag_jane, intensity: 2 },
    { tag: tag_bingley, intensity: 2 },
    { tag: tag_wickham, role: "stays away" },
    { tag: tag_netherfield },
    { tag: tag_sure, intensity: 4 },
    { tag: tag_regard, intensity: -3 },
    { tag: tag_face, intensity: -3, role: "setup" },
  ],
};

const scene_s05: Scene = {
  chapter: chapter_first,
  title: "Mr Collins won’t hear a no",
  precis:
    "<p>Mr Collins gives his reasons for marrying and takes her refusal for good manners. Her mother is beside herself. Her father is on her side, in his own way.</p>",
  notes:
    "<p>It stands for no point. She gives up safety for the whole family, and doesn’t hesitate.</p><p>Chapters 19, 20 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_elizabeth, intensity: 4, role: "refuses" },
    { tag: tag_collins, intensity: 5 },
    { tag: tag_father, intensity: 3, role: "sides with her" },
    { tag: tag_longbourn },
    { tag: tag_money, intensity: 4, role: "setup" },
  ],
};

const scene_s06: Scene = {
  chapter: chapter_first,
  title: "Netherfield is empty",
  precis:
    "<p>Bingley and his party have left for London. His sister writes to Jane that he won’t come back this winter, and whom he ought to marry.</p>",
  notes:
    "<p>Pinch 1. For the first time those who stand against the sisters show their strength. Elizabeth can only look on.</p><p>Chapter 21 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_jane, intensity: 4, role: "left behind" },
    { tag: tag_elizabeth, intensity: 3 },
    { tag: tag_bingley, intensity: 2, role: "gone" },
    { tag: tag_longbourn },
    { tag: tag_sure, intensity: 4 },
    { tag: tag_money, intensity: 3 },
  ],
};

const scene_s07: Scene = {
  chapter: chapter_first,
  title: "Charlotte says yes",
  precis:
    "<p>Charlotte Lucas accepts Mr Collins. It is his second proposal within three days. She says that she isn’t romantic, and wants a comfortable home.</p>",
  notes:
    "<p>Pinch 1. Even her closest friend judges otherwise. Elizabeth doesn’t see that Charlotte may have a reason.</p><p>Chapter 22 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_charlotte, intensity: 5, role: "decides" },
    { tag: tag_elizabeth, intensity: 3 },
    { tag: tag_collins, intensity: 2 },
    { tag: tag_money, intensity: 5 },
    { tag: tag_sure, intensity: 4 },
  ],
};

const scene_s08: Scene = {
  chapter: chapter_letter,
  title: "At Lady Catherine’s piano",
  precis:
    "<p>Elizabeth visits Charlotte. At Rosings Lady Catherine asks her about everything, and she answers as she likes. Darcy comes to the piano. He says that he has no talent for talking to strangers. She tells him to practise.</p>",
  notes:
    "<p>It stands for no point. He takes it seriously, as one will see at Pemberley.</p><p>Chapters 28 to 31 of the novel.</p>",
  importance: 1,
  tags: [
    { tag: tag_elizabeth, intensity: 4 },
    { tag: tag_catherine, intensity: 4, role: "introduced" },
    { tag: tag_darcy, intensity: 3 },
    { tag: tag_charlotte, intensity: 2 },
    { tag: tag_collins },
    { tag: tag_kent },
    { tag: tag_sure, intensity: 4 },
    { tag: tag_regard, intensity: -2 },
  ],
};

const scene_s09: Scene = {
  chapter: chapter_letter,
  title: "A friend is saved from a marriage",
  precis:
    "<p>Darcy’s cousin tells her, as praise, that Darcy has just kept a friend from an unwise marriage. She understands that it was Bingley, and Jane.</p>",
  notes:
    "<p>It leads up to the Midpoint. One could take it for Pinch 1, if it didn’t come so shortly before.</p><p>Chapter 33 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_elizabeth, intensity: 4 },
    { tag: tag_darcy, intensity: 2, role: "mentioned" },
    { tag: tag_jane, intensity: 2, role: "mentioned" },
    { tag: tag_bingley, role: "mentioned" },
    { tag: tag_kent },
    { tag: tag_sure, intensity: 5 },
    { tag: tag_regard, intensity: -5 },
  ],
};

const scene_s10: Scene = {
  chapter: chapter_letter,
  title: "The first proposal",
  precis:
    "<p>On the same evening Darcy tells her that he loves her, and how far below him her family is. She refuses him, and names Jane and Wickham as her reasons.</p>",
  notes:
    "<p>Midpoint, first half. She says everything that she believes about him. Half of it is wrong.</p><p>Chapter 34 of the novel.</p>",
  importance: 4,
  tags: [
    { tag: tag_elizabeth, intensity: 5, role: "refuses" },
    { tag: tag_darcy, intensity: 5, role: "proposes" },
    { tag: tag_jane, role: "mentioned" },
    { tag: tag_wickham, role: "mentioned" },
    { tag: tag_kent },
    { tag: tag_sure, intensity: 5 },
    { tag: tag_regard, intensity: -5 },
    { tag: tag_money, intensity: 3 },
  ],
};

const scene_s11: Scene = {
  chapter: chapter_letter,
  title: "Till this moment",
  precis:
    "<p>Darcy gives her a letter and goes. She reads what Wickham did to him and to his sister. She reads it again, walks up and down, and sees that she has been blind.</p>",
  notes:
    "<p>Midpoint, second half, and the hinge of the story. Up to here she judged others. Now she judges herself.</p><p>Chapters 35, 36 of the novel.</p>",
  importance: 4,
  tags: [
    { tag: tag_elizabeth, intensity: 5, role: "sees her mistake" },
    { tag: tag_darcy, intensity: 3, role: "in his letter" },
    { tag: tag_wickham, intensity: 3, role: "found out" },
    { tag: tag_note, intensity: 5 },
    { tag: tag_kent },
    { tag: tag_sure, intensity: -4, role: "turning point" },
    { tag: tag_regard, intensity: 0 },
  ],
};

const scene_s12: Scene = {
  chapter: chapter_letter,
  title: "Lydia may go to Brighton",
  precis:
    "<p>Elizabeth tells Jane, and they agree to keep quiet about Wickham. Lydia is invited to follow the regiment. Elizabeth warns her father. He would rather have his peace.</p>",
  notes:
    "<p>It stands for no point. She acts on what she knows, for the first time. But she tells her father only half of it.</p><p>Chapters 40, 41 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_elizabeth, intensity: 4, role: "warns" },
    { tag: tag_father, intensity: 4, role: "gives way" },
    { tag: tag_lydia, intensity: 3 },
    { tag: tag_jane, intensity: 2 },
    { tag: tag_wickham },
    { tag: tag_longbourn },
    { tag: tag_sure, intensity: -2 },
    { tag: tag_face, intensity: -2 },
  ],
};

const scene_s13: Scene = {
  chapter: chapter_deeds,
  title: "Pemberley",
  precis:
    "<p>She visits his house because he is said to be away. The housekeeper has never had a cross word from him. Then he stands before her, and is kind to her uncle and aunt.</p>",
  notes:
    "<p>It stands for no point. He shows that he has listened to her.</p><p>Chapter 43 of the novel.</p>",
  importance: 3,
  tags: [
    { tag: tag_elizabeth, intensity: 4 },
    { tag: tag_darcy, intensity: 4, role: "has changed" },
    { tag: tag_pemberley },
    { tag: tag_sure, intensity: -3 },
    { tag: tag_regard, intensity: 3 },
  ],
};

const scene_s14: Scene = {
  chapter: chapter_deeds,
  title: "A visit in Lambton",
  precis:
    "<p>Darcy brings his sister to meet her, and Bingley asks about her family in a way that means Jane. The next day everyone at Pemberley sees where Darcy looks.</p>",
  notes:
    "<p>It stands for no point. It lets her hope, so that Pinch 2 has something to take away.</p><p>Chapters 44, 45 of the novel.</p>",
  importance: 1,
  tags: [
    { tag: tag_elizabeth, intensity: 3 },
    { tag: tag_darcy, intensity: 3 },
    { tag: tag_bingley, intensity: 2, role: "returns" },
    { tag: tag_pemberley },
    { tag: tag_regard, intensity: 4 },
  ],
};

const scene_s15: Scene = {
  chapter: chapter_deeds,
  title: "Two letters from Jane",
  precis:
    "<p>Lydia has run away with Wickham, and they aren’t married. Darcy finds Elizabeth in tears, hears it, and leaves with one grave look. She thinks that this is the end.</p>",
  notes:
    "<p>Pinch 2. It hits the whole family, and she had known what he was. She understands that she could have loved Darcy, now that it seems to be over.</p><p>Chapter 46 of the novel.</p>",
  importance: 4,
  tags: [
    { tag: tag_elizabeth, intensity: 5 },
    { tag: tag_darcy, intensity: 3, role: "leaves" },
    { tag: tag_lydia, intensity: 4, role: "runs away" },
    { tag: tag_wickham, intensity: 3, role: "runs away" },
    { tag: tag_jane, intensity: 2, role: "writes" },
    { tag: tag_face, intensity: -5, role: "turning point" },
    { tag: tag_regard, intensity: 4 },
    { tag: tag_sure, intensity: -3 },
  ],
};

const scene_s16: Scene = {
  chapter: chapter_deeds,
  title: "What Lydia wasn’t to tell",
  precis:
    "<p>Wickham marries Lydia after all. She lets slip that Darcy was at the wedding. A letter from Elizabeth’s aunt explains it: he looked for the two, found them and paid.</p>",
  notes:
    "<p>Plot Turn 2. She has the last thing that she needs. This time she knows somebody from his deeds and not from his manners.</p><p>Chapters 49 to 52 of the novel.</p>",
  importance: 3,
  tags: [
    { tag: tag_elizabeth, intensity: 4, role: "learns the truth" },
    { tag: tag_darcy, intensity: 4, role: "has helped" },
    { tag: tag_lydia, intensity: 3 },
    { tag: tag_wickham, intensity: 2 },
    { tag: tag_longbourn },
    { tag: tag_money, intensity: 3 },
    { tag: tag_face, intensity: 2 },
    { tag: tag_regard, intensity: 5 },
  ],
};

const scene_s17: Scene = {
  chapter: chapter_deeds,
  title: "Bingley comes back",
  precis:
    "<p>Bingley visits with Darcy, who hardly says a word. Some days later Bingley asks Jane, and this time nobody stops him.</p>",
  notes:
    "<p>It stands for no point. It mends what Pinch 1 broke, and Darcy has had a hand in that too.</p><p>Chapters 53 to 55 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_jane, intensity: 5, role: "is engaged" },
    { tag: tag_bingley, intensity: 5, role: "proposes" },
    { tag: tag_elizabeth, intensity: 2 },
    { tag: tag_darcy, intensity: 2 },
    { tag: tag_longbourn },
    { tag: tag_money, intensity: 2 },
  ],
};

const scene_s18: Scene = {
  chapter: chapter_deeds,
  title: "Lady Catherine wants a promise",
  precis:
    "<p>Lady Catherine has heard a rumour. She drives to Longbourn and orders Elizabeth to promise that she will never marry Darcy. Elizabeth promises nothing.</p>",
  notes:
    "<p>It stands between Plot Turn 2 and the Resolution. By telling Darcy of it, his aunt gives him hope. So one may also see the second turn here.</p><p>Chapter 56 of the novel.</p>",
  importance: 3,
  tags: [
    { tag: tag_elizabeth, intensity: 5, role: "won’t promise" },
    { tag: tag_catherine, intensity: 5 },
    { tag: tag_darcy, role: "mentioned" },
    { tag: tag_longbourn },
    { tag: tag_money, intensity: 4 },
    { tag: tag_regard, intensity: 5 },
  ],
};

const scene_s19: Scene = {
  chapter: chapter_deeds,
  title: "The second proposal",
  precis:
    "<p>On a walk she thanks him for Lydia. He says that his feelings are what they were in April, and that one word will silence him for ever. She has another word for him.</p>",
  notes:
    "<p>Resolution. Both say where they were wrong. It is the first proposal turned round.</p><p>Chapter 58 of the novel.</p>",
  importance: 4,
  tags: [
    { tag: tag_elizabeth, intensity: 5, role: "accepts" },
    { tag: tag_darcy, intensity: 5, role: "asks again" },
    { tag: tag_catherine, role: "mentioned" },
    { tag: tag_note, role: "remembered" },
    { tag: tag_sure, intensity: -5 },
    { tag: tag_regard, intensity: 5, role: "payoff" },
  ],
};

const scene_s20: Scene = {
  chapter: chapter_deeds,
  title: "What she has to explain",
  precis:
    "<p>Her father thinks that she can’t stand the man. She tells him what Darcy is like, and what he has done. Then the letters are written, and in the end even Lady Catherine comes to see Pemberley.</p>",
  notes:
    "<p>Resolution. It mirrors the hook: everyone had learned from her that he was proud, and she takes it back.</p><p>Chapters 59 to 61 of the novel.</p>",
  importance: 2,
  tags: [
    { tag: tag_elizabeth, intensity: 4 },
    { tag: tag_father, intensity: 3, role: "gives his blessing" },
    { tag: tag_darcy, intensity: 2 },
    { tag: tag_jane },
    { tag: tag_catherine, role: "is reconciled" },
    { tag: tag_longbourn },
    { tag: tag_pemberley },
    { tag: tag_sure, intensity: -5, role: "payoff" },
    { tag: tag_money, intensity: -2, role: "payoff" },
    { tag: tag_face, intensity: 3, role: "payoff" },
    { tag: tag_regard, intensity: 5 },
  ],
};

export const story: Story = {
  format: 1,
  title: "Pride and Prejudice",
  synopsis:
    "<p>Elizabeth Bennet is proud of how well she sees through people, and takes against a man who has insulted her. When he proposes she tells him what she thinks of him. His answer shows her that she was wrong, and what he does next shows her how much.</p>",
  chapters: [chapter_first, chapter_letter, chapter_deeds],
  tags: [
    tag_elizabeth,
    tag_darcy,
    tag_jane,
    tag_bingley,
    tag_wickham,
    tag_lydia,
    tag_collins,
    tag_charlotte,
    tag_catherine,
    tag_father,
    tag_longbourn,
    tag_netherfield,
    tag_kent,
    tag_pemberley,
    tag_note,
    tag_sure,
    tag_regard,
    tag_money,
    tag_face,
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
  ],
  notes:
    "<p>This is one reading of Jane Austen’s novel from 1813, in words of its own. The three chapters are its three volumes, and each note names the chapters of the book.</p><p>The notes also say where a scene stands in Dan Wells’s seven points. They follow Elizabeth’s judgement of people. So the Midpoint is the first proposal together with the letter, which turns what Wickham said in Plot Turn 1 into its opposite. Not every scene stands for a point, and some points have two. Darcy changes as much as she does, and a map of his own would look different.</p><p>In Intensity, “Sure of her first impression” falls all at once while “Regard for Darcy” rises slowly.</p>",
  guide: "seven-points",
};
