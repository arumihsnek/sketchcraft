import { figure, personRecipe } from "../../../kit/figures.mjs";

const THIGH = 118; // knees drawn up
const HUG = [50, 58]; // arms reaching out to rest on the knees
const LEAN = 8;
const FLOOR = 0;

export const { meta, variants, build } = personRecipe({
  id: "sitting-knees-up", name: "Sitting on the ground, knees up", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "ground", "floor", "knees", "relaxed", "scale figure", "previs"],
  description: "A stylised low-poly adult sitting on the ground with the knees drawn up and the arms stretched out over them: for a park, a stoop or a waterfront. 1.75 m standing, facing -Y, the sit bones and feet on z = 0. About 150 faces, no likeness.",
  defaults: { top: "clothPlum", bottom: "clothDenim", skin: "skinBrown", hair: "hairBlack" },
  unit: [0.3234, 0.3874, 0.52],
  variants: {
    default: { params: {}, requests: ["a person sitting with knees up", "a figure on the ground hugging their knees", "someone sitting on a stoop"] },
    yellow: { params: { top: "clothMustard", bottom: "charcoal", skin: "skinFair", hair: "hairBlonde", height: 1.62 }, requests: ["a person in yellow sitting with knees drawn up", "a 1.62 m figure hugging their knees"] },
    tall: { params: { top: "sage", bottom: "black", skin: "skinTan", hair: "hairGrey", height: 1.85 }, requests: ["a tall person sitting with their knees up", "a 1.85 m figure sitting on the ground"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", seat: FLOOR, pose: { thigh: THIGH }, lean: LEAN, arms: { L: HUG, R: HUG } })],
});
