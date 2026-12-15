import { armCentre, carried, figure, personRecipe, POSES } from "../../../kit/figures.mjs";
import { HELD } from "../../../kit/dimensions.mjs";

const BAG_COLOURS = ["clothRust", "postalBlue", "parkGreen", "linen", "signalRed", "black"];
const SWING = { arms: { L: [-6, -4], R: [8, 10] } }; // bags weigh the arms down: they swing little

export const { meta, variants, build } = personRecipe({
  id: "walking-shopping", name: "Walking with shopping bags", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "shopping", "bags", "pedestrian", "scale figure", "previs"],
  description: "A stylised low-poly adult walking with a shopping bag in each hand (the bag colours are options). 1.75 m by default, facing -Y, feet on z = 0. About 190 faces, no likeness or brand.",
  defaults: { top: "clothMustard", bottom: "clothDenim", skin: "skinFair", hair: "hairBrown" },
  extraParams: { bag: { default: "clothRust", options: BAG_COLOURS }, bag2: { default: "linen", options: BAG_COLOURS } },
  size: (p) => [2 * (armCentre() * p.height + HELD.shopping[0] / 2), 0.5337 * p.height, 0.9709 * p.height],
  variants: {
    default: { params: {}, requests: ["a person walking with shopping bags", "a pedestrian carrying two shopping bags", "someone walking with bags in both hands"] },
    green: { params: { bag: "parkGreen", bag2: "signalRed", top: "white", bottom: "charcoal", skin: "skinDeep", hair: "hairBlack", height: 1.68 }, requests: ["a shopper with green and red bags", "a 1.68 m person walking with two bags"] },
    blue: { params: { bag: "postalBlue", bag2: "black", top: "clothPlum", bottom: "black", skin: "skinTan", height: 1.8 }, requests: ["a tall shopper walking with blue bags", "a 1.8 m person carrying shopping"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", ...POSES.walk, ...SWING,
    props: ({ hands }) => [
      carried(k, "Left bag", { hand: hands.L, size: HELD.shopping, mat: p.bag2, handleMat: "black" }),
      carried(k, "Right bag", { hand: hands.R, size: HELD.shopping, mat: p.bag, handleMat: "black" }),
    ],
  })],
});
