import { figure, personRecipe } from "../../../kit/figures.mjs";

const LEGS = [90, 90]; // both legs straight out in front
const ARM = [-44, -44]; // hands on the ground behind the hips, leaning back on them
const LEAN = -6;
const FLOOR = 0; // the thighs rest on the ground

export const { meta, variants, build } = personRecipe({
  id: "sitting-ground-legs-out", name: "Sitting on the ground, legs out", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "ground", "floor", "lawn", "picnic", "scale figure", "previs"],
  description: "A stylised low-poly adult sitting on the ground with the legs stretched out in front and hands on the ground behind: for a lawn, a beach or a picnic. 1.75 m standing, facing -Y, the sit bones and soles on z = 0. About 150 faces, no likeness.",
  defaults: { top: "clothRust", bottom: "clothKhaki", skin: "skinTan", hair: "hairBrown" },
  unit: [0.3234, 0.8931, 0.5211],
  variants: {
    default: { params: {}, requests: ["a person sitting on the ground", "a figure sitting on the grass with legs out", "someone sitting on the floor"] },
    teal: { params: { top: "clothTeal", bottom: "clothDenim", skin: "skinFair", hair: "hairRed", height: 1.65 }, requests: ["a person in teal sitting on the lawn", "a 1.65 m figure seated on the ground"] },
    tall: { params: { top: "white", bottom: "charcoal", skin: "skinDeep", hair: "hairBlack", height: 1.86 }, requests: ["a tall person sitting on the beach", "a 1.86 m seated figure, legs stretched out"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", seat: FLOOR, legs: { L: LEGS, R: LEGS }, lean: LEAN, arms: { L: ARM, R: ARM } })],
});
