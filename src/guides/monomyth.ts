import type { Guide } from "./guide.ts";

const STAGES = "https://en.wikipedia.org/wiki/Hero%27s_journey";

export const MONOMYTH: Guide = {
  name: "Joseph Campbell’s Monomyth",
  purpose:
    "Follows a hero of myth out of the known world, through a change in the unknown one, and back with a gift for others.",
  background:
    "Joseph Campbell compared myths and folk tales from all over the world, and described what he saw in common in The Hero with a Thousand Faces, in 1949. He knew of few stories with all seventeen stages. Scholars of folklore have criticised that he chose what fitted, and that his hero is mostly a man. The short names are Plotty’s, and each note gives Campbell’s own. The examples come from different tales. Christopher Vogler’s version in twelve stages is a guide of its own.",
  source: "Wikipedia",
  stages: [
    {
      name: "The call",
      part: "Departure",
      hint: "Something draws the hero towards the unknown.",
      purpose:
        "Campbell: The Call to Adventure. It can be a summons, an accident or a mistake. It shows that the known world has become too small.",
      example:
        "In The Frog King, a golden ball rolls into a well, and a frog offers to bring it back.",
      link: `${STAGES}#The_Call_to_Adventure`,
    },
    {
      name: "Refusal",
      part: "Departure",
      hint: "The hero won’t go, or not yet.",
      purpose:
        "Campbell: Refusal of the Call. Fear or duty holds the hero back. In some tales the story ends here, and life stands still.",
      example:
        "In a Greek myth, Daphne flees from the love of the god Apollo, and becomes a laurel tree.",
      link: `${STAGES}#Refusal_of_the_Call`,
    },
    {
      name: "Strange help",
      part: "Departure",
      hint: "A helper gives the hero what they will need.",
      purpose:
        "Campbell: Supernatural Aid. It comes to those who have set out, often from someone old or overlooked. It says that the hero isn’t alone.",
      example:
        "In the Grimms’ Cinderella, a bird in the tree on her mother’s grave throws down her dress for the feast.",
      link: `${STAGES}#Supernatural_Aid`,
    },
    {
      name: "The border",
      part: "Departure",
      hint: "The hero leaves the known world.",
      purpose:
        "Campbell: The Crossing of the First Threshold. Often someone guards it. On the other side the old rules don’t hold.",
      example:
        "In Jack and the Beanstalk, Jack climbs through the clouds and comes to the house of a giant.",
      link: `${STAGES}#The_Crossing_of_the_First_Threshold`,
    },
    {
      name: "Swallowed",
      part: "Departure",
      hint: "The unknown closes over the hero.",
      purpose:
        "Campbell: The Belly of the Whale. To the world the hero seems dead. It is a kind of death, of the one who set out.",
      example: "In Little Red Riding Hood, the wolf swallows the girl, and she comes out alive.",
      link: `${STAGES}#Belly_of_the_Whale`,
    },
    {
      name: "Trials",
      part: "Initiation",
      hint: "The hero is tested, again and again.",
      purpose:
        "Campbell: The Road of Trials. There are often three, and some are failed. The helper from before can still be of use.",
      example:
        "In the tale of Cupid and Psyche, Psyche must sort a heap of mixed grain in one night. Ants do it for her.",
      link: `${STAGES}#The_Road_of_Trials`,
    },
    {
      name: "Deep love",
      part: "Initiation",
      hint: "The hero meets a love that holds everything.",
      purpose:
        "Campbell: The Meeting with the Goddess. In his myths the hero is a man and this is a woman or a goddess. It can be anyone who accepts the hero as a whole.",
      example:
        "In an Irish tale, Niall kisses an ugly old woman who guards a well. She becomes beautiful and makes him king.",
      link: `${STAGES}#The_Meeting_with_the_Goddess`,
    },
    {
      name: "Lure",
      part: "Initiation",
      hint: "Something tempts the hero to give up.",
      purpose:
        "Campbell: Woman as the Temptress. The name shows its time, and he meant all the pleasures of life by it. What matters is what could keep this hero from going on.",
      example:
        "In the Odyssey, Odysseus has himself tied to the mast to hear the Sirens and still sail past them.",
      link: `${STAGES}#Woman_as_a_Temptress`,
    },
    {
      name: "Power",
      part: "Initiation",
      hint: "The hero faces whoever has power over them.",
      purpose:
        "Campbell: Atonement with the Father. It needn’t be a father. The hero stops fearing this power or fighting it, and is accepted by it.",
      example:
        "In a Navajo story that Campbell retells, twin brothers go to their father, the Sun, who tests them before he knows them as his own.",
      link: `${STAGES}#Atonement_with_the_Father/Abyss`,
    },
    {
      name: "Insight",
      part: "Initiation",
      hint: "The hero sees beyond what they were.",
      purpose:
        "Campbell: Apotheosis, which means becoming a god. The hero understands something that takes away fear, and rests before the end of the quest.",
      example:
        "In a Greek myth, what was mortal in Heracles burns away on the pyre, and the gods take him in.",
      link: `${STAGES}#Apotheosis`,
    },
    {
      name: "The prize",
      part: "Initiation",
      hint: "The hero gains what the journey was for.",
      purpose:
        "Campbell: The Ultimate Boon. All before it made the hero ready for this. It is often meant for more people than the hero.",
      example:
        "In the epic of Gilgamesh, he brings up a plant from the bottom of the sea that makes the old young again.",
      link: `${STAGES}#The_Ultimate_Boon`,
    },
    {
      name: "Staying",
      part: "Return",
      hint: "The hero doesn’t want to go back.",
      purpose:
        "Campbell: Refusal of the Return. Why leave a place of bliss for the old world, which may not even listen?",
      example:
        "In an Irish tale, Oisín stays with Niamh in the Land of Youth, and doesn’t notice that three hundred years go by.",
      link: `${STAGES}#Refusal_of_the_Return`,
    },
    {
      name: "The escape",
      part: "Return",
      hint: "The hero has to flee with the prize.",
      purpose:
        "Campbell: The Magic Flight. If the prize was guarded, the way back is a chase, and it can be as wild as the way there.",
      example:
        "In a Russian tale, a girl who flees from Baba Yaga throws a comb behind her, and it becomes a thick forest.",
      link: `${STAGES}#The_Magic_Flight`,
    },
    {
      name: "Rescue",
      part: "Return",
      hint: "Someone from home brings the hero back.",
      purpose:
        "Campbell: Rescue from Without. The hero can be too hurt, or too content, to come back alone. The world wants them again.",
      example:
        "In a Sumerian myth, Inanna lies dead in the underworld until her servant gets help for her from the gods.",
      link: `${STAGES}#Rescue_from_Without`,
    },
    {
      name: "Coming home",
      part: "Return",
      hint: "The hero must live in the old world again.",
      purpose:
        "Campbell: The Crossing of the Return Threshold. What was learned there has to stand up to ordinary days here, where few understand it.",
      example:
        "In a Japanese tale, Urashima comes home from the palace under the sea and finds that everyone he knew is long dead.",
      link: `${STAGES}#The_Crossing_of_the_Return_Threshold`,
    },
    {
      name: "Both worlds",
      part: "Return",
      hint: "The hero is at home in both worlds.",
      purpose:
        "Campbell: Master of the Two Worlds. The hero can go from one to the other, and loses neither through it.",
      example:
        "In a Greek myth, Persephone spends a part of each year with the dead and a part with her mother, and belongs to both.",
      link: `${STAGES}#Master_of_the_Two_Worlds`,
    },
    {
      name: "Freedom",
      part: "Return",
      hint: "The hero lives without fear of what comes.",
      purpose:
        "Campbell: Freedom to Live. Whoever no longer fears an end can live in the moment, and act without holding on to what comes of it.",
      example:
        "In a Welsh tale, the boy Gwion is chased through many shapes and born again as the poet Taliesin, who speaks up before a king.",
      link: `${STAGES}#Freedom_to_Live`,
    },
  ],
};
