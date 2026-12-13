import { armCentre, carried, figure, personRecipe } from "../../../kit/figures.mjs";
import { HELD } from "../../../kit/dimensions.mjs";

const BAG_ARM = [3, 6];
const BAG_COLOURS = ["clothRust", "postalBlue", "parkGreen", "linen", "signalRed", "black"];

export const { meta, variants, build } = personRecipe({
  id: "holding-bag", name: "Standing, holding a bag", pack: "Standing",
  tags: ["person", "people", "figure", "standing", "bag", "shopping", "tote", "scale figure", "previs"],
  description: "A stylised low-poly adult standing with a tote bag hanging from the right hand (the bag colour is an option). 1.75 m by default, facing -Y, feet on z = 0. About 150 faces, no likeness or brand.",
  defaults: { top: "clothPlum", bottom: "black", skin: "skinTan", hair: "hairBrown" },
  extraParams: { bag: { default: "clothRust", options: BAG_COLOURS } },
  unit: [0.3234, 0.1754, 1],
  size: (p) => [(0.3234 / 2 + armCentre()) * p.height + HELD.tote[0] / 2, 0.1754 * p.height, p.height],
  variants: {
    default: { params: {}, requests: ["a person holding a shopping bag", "a standing figure carrying a tote bag", "someone with a bag in one hand"] },
    green: { params: { bag: "parkGreen", top: "white", bottom: "clothDenim", skin: "skinFair", height: 1.7 }, requests: ["a person standing with a green bag", "a 1.7 m figure carrying a green tote"] },
    red: { params: { bag: "signalRed", top: "charcoal", skin: "skinDeep", hair: "hairBlack", height: 1.8 }, requests: ["a tall person holding a red bag", "a 1.8 m figure with a red shopping bag"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", arms: { L: [3, 6], R: BAG_ARM },
    props: ({ hands }) => [carried(k, "Bag", { hand: hands.R, size: HELD.tote, mat: p.bag, handleMat: "black" })],
  })],
});
