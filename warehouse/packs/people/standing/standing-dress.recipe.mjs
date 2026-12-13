import { figure, personRecipe } from "../../../kit/figures.mjs";

export const { meta, variants, build } = personRecipe({
  id: "standing-dress", name: "Standing, in a dress", pack: "Standing",
  tags: ["person", "people", "woman", "figure", "standing", "dress", "skirt", "scale figure", "entourage", "previs"],
  description: "A stylised low-poly standing adult in a knee-length dress with shoulder-length hair, arms down. 1.7 m by default (1.55 to 1.9 m), facing -Y, feet on z = 0. About 130 faces, no likeness.",
  defaults: { top: "clothPlum", bottom: "black", height: 1.7, skin: "skinFair", hair: "hairBrown" },
  unit: [0.3234, 0.1988, 1],
  variants: {
    default: { params: {}, requests: ["a woman standing in a dress", "a standing figure in a plum dress", "a person in a knee-length dress with long hair"] },
    blue: { params: { top: "postalBlue", skin: "skinTan", hair: "hairBlack", height: 1.62 }, requests: ["a woman in a blue dress standing", "a 1.62 m figure in a dress"] },
    yellow: { params: { top: "clothMustard", skin: "skinDeep", hair: "hairBlack", height: 1.76 }, requests: ["a tall woman in a yellow dress", "a standing person in a mustard dress, 1.76 m"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", skirt: true, longHair: true })],
});
