import { figure, personRecipe } from "../../../kit/figures.mjs";

const SPACING = 0.3; // between the middles of neighbours (a fraction of the height)
const STAGGER = 0.09; // the outer two stand this far ahead of the middle one
const TURN = 14;
const OTHERS = [
  { x: -1, height: 0.94, top: "clothTeal", bottom: "black", skin: "skinBrown", hair: "hairBlack", longHair: true, facing: -TURN },
  { x: 1, height: 1.04, top: "signalRed", bottom: "clothDenim", skin: "skinTan", hair: "hairGrey", facing: TURN },
];

export const { meta, variants, build } = personRecipe({
  id: "group-of-three", name: "Group of three", pack: "Standing",
  tags: ["person", "people", "figure", "standing", "group", "crowd", "queue", "scale figure", "entourage", "previs"],
  description: "Three stylised low-poly adults standing together in a loose group for a crowd or queue: the middle one is the 1.75 m figure, the others are 6 percent shorter and 4 percent taller, turned in a little toward each other. Centred, feet on z = 0. About 380 faces, no likeness.",
  defaults: { top: "clothMustard", bottom: "charcoal", skin: "skinFair", hair: "hairBrown" },
  unit: [0.9223, 0.2857, 1.04],
  variants: {
    default: { params: {}, requests: ["a group of three people", "three people standing together", "a small crowd of three standing figures"] },
    tall: { params: { height: 1.84, top: "white", bottom: "postalBlue", skin: "skinTan" }, requests: ["a group of three tall people", "three standing friends, the middle one 1.84 m"] },
    short: { params: { height: 1.62, top: "parkGreen", bottom: "clothKhaki", skin: "skinDeep", hair: "hairBlack" }, requests: ["a group of three shorter people", "three people in a queue, the middle one 1.62 m"] },
  },
  parts: (k, p, o) => [
    figure(k, { ...o, name: "Person 2" }),
    ...OTHERS.map(({ x, height, facing, ...look }, i) => figure(k, { ...o, ...look, H: p.height * height, name: i ? "Person 3" : "Person 1", at: [x * SPACING * p.height, -STAGGER * p.height], facing })),
  ],
});
