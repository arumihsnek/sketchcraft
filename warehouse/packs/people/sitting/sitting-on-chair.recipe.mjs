import { figure, personRecipe, seatParam, seatedSize } from "../../../kit/figures.mjs";

const LAP_ARM = [12, 78]; // hands resting on the thighs

export const { meta, variants, build } = personRecipe({
  id: "sitting-on-chair", name: "Sitting on a chair", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "chair", "scale figure", "entourage", "previs"],
  description: "A stylised low-poly adult sitting upright with hands on the lap: the thighs rest at seat height (0.45 m by default, set with `seat`) so the figure drops onto a Warehouse chair, stool or bench; the feet reach the floor at z = 0. 1.75 m when standing, facing -Y. About 150 faces, no likeness.",
  defaults: { top: "clothTeal", bottom: "charcoal", skin: "skinTan", hair: "hairBrown" },
  extraParams: seatParam(),
  size: seatedSize(0.3234),
  variants: {
    default: { params: {}, requests: ["a person sitting on a chair", "a seated figure, thighs at 45 cm seat height", "a scale figure sitting down"] },
    low: { params: { seat: 0.4, top: "signalRed", bottom: "clothDenim", skin: "skinFair", hair: "hairBlonde", height: 1.65 }, requests: ["a person sitting on a low seat, 40 cm", "a 1.65 m figure seated in a red top"] },
    tall: { params: { top: "white", bottom: "black", skin: "skinDeep", hair: "hairBlack", height: 1.88 }, requests: ["a tall person sitting down", "a 1.88 m seated figure on a chair"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", seat: p.seat, arms: { L: LAP_ARM, R: LAP_ARM } })],
});
