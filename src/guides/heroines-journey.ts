import type { Guide } from "./guide.ts";

/** Straight to a sentence, on a page without places to go to. */
const JOURNEY = "https://maureenmurdock.com/articles-the-heroines-journey/#:~:text=";

export const HEROINES_JOURNEY: Guide = {
  name: "Maureen Murdock’s Heroine’s Journey",
  purpose:
    "Follows someone who succeeds by the values of others, finds that it isn’t enough, and turns inward to become whole.",
  background:
    "Maureen Murdock, a student of Joseph Campbell’s work, wrote it in 1990 in answer to his hero’s journey. These are the stages of her own account from 2016, in Plotty’s words and in one reading of them. By feminine and masculine she means two sides of a person, so it isn’t only for women.",
  source: "Maureen Murdock’s site",
  stages: [
    {
      name: "Separation",
      hint: "She turns away from where she comes from.",
      purpose:
        "Murdock calls it the separation from the feminine. What she rejects seems weak or small to her. It is a part of herself, and she will miss it later.",
      example:
        "In Little Women, Jo would rather go off to fight alongside her father. She bristles at the thought of growing up into the sort of lady her aunt expects.",
      link: `${JOURNEY}begins%20with%20an%20Initial%20Separation`,
    },
    {
      name: "New values",
      hint: "She takes on the values of those with power.",
      purpose:
        "Murdock calls it the identification with the masculine. Someone’s approval becomes the measure of her worth, often that of a father or a mentor.",
      example:
        "In The Devil Wears Prada, Andy once laughed at the fuss over clothes. Now she asks Nigel to dress her so Miranda will take her seriously.",
      link: `${JOURNEY}Athena%20symbolizes%20the%20second%20stage`,
    },
    {
      name: "Trials",
      hint: "She proves herself by the rules of others.",
      purpose:
        "On the road of trials she gains real skill and strength. Inside, she also fights what she was told about herself.",
      example:
        "In The Devil Wears Prada, Miranda demands an unpublished Harry Potter manuscript for her twins. Andy calls in a favour and gets a copy for each child.",
      link: `${JOURNEY}the%20Road%20of%20Trials%20where%20the%20focus`,
    },
    {
      name: "Emptiness",
      hint: "She has what she wanted, and it feels empty.",
      purpose:
        "Murdock calls it spiritual aridity. Outward success brings the question of who she has become for it. The story turns from winning to asking.",
      example:
        "In The Devil Wears Prada, Andy has won the coveted trip to Paris. When Miranda praises her for getting ahead at Emily’s expense, Andy recoils.",
      link: `${JOURNEY}may%20experience%20a%20sense%20of%20Spiritual%20Aridity`,
    },
    {
      name: "Descent",
      hint: "A loss or a crisis makes her stop, and look within.",
      purpose:
        "From outside it can look as if nothing happens. It can’t be hurried, and what held her up until now no longer does.",
      example:
        "In Inside Out, Joy is stranded in the memory dump. As she studies one of Riley’s happiest memories, she discovers how much sadness came before it.",
      link: `${JOURNEY}faced%20with%20a%20Descent`,
    },
    {
      name: "Yearning",
      hint: "She longs for what she left behind.",
      purpose:
        "She reaches for the side of herself that she rejected at the start, and often for a mother or a friend. She sees now what it was worth.",
      example:
        "In Lady Bird, Christine has finally got to New York. She phones home to tell her mother how much she loves the streets of Sacramento she was so eager to leave.",
      link: `${JOURNEY}There%20is%20an%20Urgent%20Yearning`,
    },
    {
      name: "Healing",
      hint: "She sorts what harmed her from what she can keep.",
      purpose:
        "Murdock calls it healing the wounded masculine. The strength she gained was never the enemy, only that it ruled alone.",
      example:
        "In Inside Out, Joy gives Sadness the controls. She has seen that letting Riley cry can bring her the comfort Joy tried so hard to provide.",
      link: `${JOURNEY}involves%20Healing%20the%20Unrelated`,
    },
    {
      name: "Union",
      hint: "Both sides of her work together.",
      purpose:
        "Murdock calls it a sacred marriage, of the two sides within one person. She doesn’t go back to who she was. She can do now what neither side could alone.",
      example:
        "In Baby Boom, J.C. turns down the chance to sell her baby food business and go back to corporate life. She can run a company and raise Elizabeth in Vermont.",
      link: `${JOURNEY}the%20Sacred%20Marriage%20of%20the`,
    },
  ],
  perimeter: {
    concepts: [
      {
        name: "Mind",
        over: 3,
        hint: "She learns what the world rewards, and wins it.",
        purpose:
          "Murdock says that the mind drives the first part of the journey. The first three stages are about what can be planned, proved and achieved. That the part ends there is Plotty’s reading.",
        example:
          "In Baby Boom, J.C. works day and night, and is about to become a partner in her firm.",
        link: "https://maureenmurdock.com/articles-the-heroines-journey/#:~:text=is%20propelled%20by%20the%20mind",
      },
      {
        name: "Heart",
        over: 5,
        hint: "She asks what it is all for, and listens.",
        purpose:
          "Murdock says that the second part answers to the heart. From the emptiness on, success no longer helps, and she has to find what she had left behind.",
        example:
          "In Baby Boom, J.C. leaves New York for an old house in Vermont with Elizabeth. There she finds out what she wants.",
        link: "https://maureenmurdock.com/articles-the-heroines-journey/#:~:text=in%20response%20to%20the%20heart",
      },
    ],
  },
};
