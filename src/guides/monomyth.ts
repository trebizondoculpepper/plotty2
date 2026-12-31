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
        "In The Frog King, a princess loses her golden ball down a well. A voice from the water offers to fetch it if she’ll take a frog as her companion.",
      link: `${STAGES}#The_Call_to_Adventure`,
    },
    {
      name: "Refusal",
      part: "Departure",
      hint: "The hero won’t go, or not yet.",
      purpose:
        "Campbell: Refusal of the Call. Fear or duty holds the hero back. In some tales the story ends here, and life stands still.",
      example:
        "In the Book of Jonah, God sends Jonah east to Nineveh. Jonah boards a ship bound for Tarshish in the opposite direction.",
      link: `${STAGES}#Refusal_of_the_Call`,
    },
    {
      name: "Strange help",
      part: "Departure",
      hint: "A helper gives the hero what they will need.",
      purpose:
        "Campbell: Supernatural Aid. It comes to those who have set out, often from someone old or overlooked. It says that the hero isn’t alone.",
      example:
        "In the Grimms’ Cinderella, a bird in the tree on her mother’s grave throws down the dress and shoes Cinderella needs for the feast.",
      link: `${STAGES}#Supernatural_Aid`,
    },
    {
      name: "The border",
      part: "Departure",
      hint: "The hero leaves the known world.",
      purpose:
        "Campbell: The Crossing of the First Threshold. Often someone guards it. On the other side the old rules don’t hold.",
      example:
        "In Jack and the Beanstalk, Jack climbs through the clouds and steps into a land where a giant lives.",
      link: `${STAGES}#The_Crossing_of_the_First_Threshold`,
    },
    {
      name: "Swallowed",
      part: "Departure",
      hint: "The unknown closes over the hero.",
      purpose:
        "Campbell: The Belly of the Whale. To the world the hero seems dead. It is a kind of death, of the one who set out.",
      example:
        "In the Book of Jonah, the sailors throw Jonah overboard. A great fish swallows him and he spends three days in its belly.",
      link: `${STAGES}#Belly_of_the_Whale`,
    },
    {
      name: "Trials",
      part: "Initiation",
      hint: "The hero is tested, again and again.",
      purpose:
        "Campbell: The Road of Trials. There are often three, and some are failed. The helper from before can still be of use.",
      example:
        "In Cupid and Psyche, Venus orders Psyche to sort a mountain of seeds, collect wool from dangerous sheep and fetch water from a sheer cliff. Each task calls for a different helper.",
      link: `${STAGES}#The_Road_of_Trials`,
    },
    {
      name: "Deep love",
      part: "Initiation",
      hint: "The hero meets a love that holds everything.",
      purpose:
        "Campbell: The Meeting with the Goddess. In his myths the hero is a man and this is a woman or a goddess. It can be anyone who accepts the hero as a whole.",
      example:
        "In Beauty and the Beast, Beauty returns to find the Beast dying. She tells him she loves him while he still has the face that first terrified her.",
      link: `${STAGES}#The_Meeting_with_the_Goddess`,
    },
    {
      name: "Lure",
      part: "Initiation",
      hint: "Something tempts the hero to give up.",
      purpose:
        "Campbell: Woman as the Temptress. The name shows its time, and he meant all the pleasures of life by it. What matters is what could keep this hero from going on.",
      example:
        "In the Odyssey, some of the crew taste the lotus and lose all desire to go home. Odysseus has to drag them back to the ships.",
      link: `${STAGES}#Woman_as_a_Temptress`,
    },
    {
      name: "Power",
      part: "Initiation",
      hint: "The hero faces whoever has power over them.",
      purpose:
        "Campbell: Atonement with the Father. It needn’t be a father. The hero stops fearing this power or fighting it, and is accepted by it.",
      example:
        "In Return of the Jedi, Luke throws away his lightsaber rather than kill his father. When the Emperor attacks Luke, Vader turns on his master to save his son.",
      link: `${STAGES}#Atonement_with_the_Father/Abyss`,
    },
    {
      name: "Insight",
      part: "Initiation",
      hint: "The hero sees beyond what they were.",
      purpose:
        "Campbell: Apotheosis, which means becoming a god. The hero understands something that takes away fear, and rests before the end of the quest.",
      example:
        "In The Matrix, Neo gets back to his feet and sees the corridor as streams of code. The bullets he once struggled to dodge stop when he raises a hand.",
      link: `${STAGES}#Apotheosis`,
    },
    {
      name: "The prize",
      part: "Initiation",
      hint: "The hero gains what the journey was for.",
      purpose:
        "Campbell: The Ultimate Boon. All before it made the hero ready for this. It is often meant for more people than the hero.",
      example:
        "In The Wizard of Oz, the Scarecrow receives a diploma. He immediately starts reciting a theorem, convinced at last that he has the brains he came for.",
      link: `${STAGES}#The_Ultimate_Boon`,
    },
    {
      name: "Staying",
      part: "Return",
      hint: "The hero doesn’t want to go back.",
      purpose:
        "Campbell: Refusal of the Return. Why leave a place of bliss for the old world, which may not even listen?",
      example:
        "In Peter Pan, Wendy offers Peter a home with her family. He would have to grow up, so he flies back to Neverland instead.",
      link: `${STAGES}#Refusal_of_the_Return`,
    },
    {
      name: "The escape",
      part: "Return",
      hint: "The hero has to flee with the prize.",
      purpose:
        "Campbell: The Magic Flight. If the prize was guarded, the way back is a chase, and it can be as wild as the way there.",
      example:
        "In Jack and the Beanstalk, Jack grabs the golden harp. It cries out to its master, and the giant races after Jack down the beanstalk.",
      link: `${STAGES}#The_Magic_Flight`,
    },
    {
      name: "Rescue",
      part: "Return",
      hint: "Someone from home brings the hero back.",
      purpose:
        "Campbell: Rescue from Without. The hero can be too hurt, or too content, to come back alone. The world wants them again.",
      example:
        "In The Lord of the Rings, Frodo and Sam are stranded on a slope of Mount Doom surrounded by lava. Gandalf comes with the eagles to carry them away.",
      link: `${STAGES}#Rescue_from_Without`,
    },
    {
      name: "Coming home",
      part: "Return",
      hint: "The hero must live in the old world again.",
      purpose:
        "Campbell: The Crossing of the Return Threshold. What was learned there has to stand up to ordinary days here, where few understand it.",
      example:
        "In The Lord of the Rings, Frodo is back in the Shire. His friends can settle down again, but his old wound still hurts and even home feels strange to him.",
      link: `${STAGES}#The_Crossing_of_the_Return_Threshold`,
    },
    {
      name: "Both worlds",
      part: "Return",
      hint: "The hero is at home in both worlds.",
      purpose:
        "Campbell: Master of the Two Worlds. The hero can go from one to the other, and loses neither through it.",
      example:
        "In the myth of Persephone, the daughter who returns to her mother Demeter each year is also the queen who rules beside Hades in the underworld.",
      link: `${STAGES}#Master_of_the_Two_Worlds`,
    },
    {
      name: "Freedom",
      part: "Return",
      hint: "The hero lives without fear of what comes.",
      purpose:
        "Campbell: Freedom to Live. Whoever no longer fears an end can live in the moment, and act without holding on to what comes of it.",
      example:
        "In A Christmas Carol, Scrooge wakes on Christmas morning after seeing his own grave. He laughs, orders a turkey for the Cratchits and goes to dinner with his nephew.",
      link: `${STAGES}#Freedom_to_Live`,
    },
  ],
  perimeter: {
    concepts: [
      {
        name: "Departure",
        over: 5,
        hint: "The hero is drawn out of the known world.",
        purpose:
          "Campbell: Departure, also called Separation. It holds the first five stages. Each of them loosens what tied the hero to home.",
        example: "In Star Wars, Luke leaves the farm where he grew up and flies away with Obi-Wan.",
        link: `${STAGES}#Departure`,
      },
      {
        name: "Initiation",
        over: 6,
        hint: "Trials and meetings change who the hero is.",
        purpose:
          "Campbell: Initiation. It holds the six stages in the middle, from the road of trials to the prize. The hero goes through them in the unknown world.",
        example:
          "In Star Wars, Luke gets Leia out of the Death Star and sees Obi-Wan fall. From then on he has to find his own way.",
        link: `${STAGES}#Initiation`,
      },
      {
        name: "Return",
        over: 6,
        hint: "The hero comes back with something for others.",
        purpose:
          "Campbell: Return. It holds the last six stages. Coming back can be as hard as leaving, and without it nobody else would gain anything.",
        example:
          "In Star Wars, Luke joins the rebels with what he has learned. He trusts in the Force, and it saves them all.",
        link: `${STAGES}#Return`,
      },
    ],
  },
};
