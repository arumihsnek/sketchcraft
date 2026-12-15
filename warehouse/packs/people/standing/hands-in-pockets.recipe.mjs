import { figure, personRecipe } from "../../../kit/figures.mjs";

const POCKET_ARM = [4, 38]; // the upper arm hangs, the forearm angles forward to the hip pocket

export const { meta, variants, build } = personRecipe({
  id: "hands-in-pockets", name: "Standing, hands in pockets", pack: "Standing",
  tags: ["person", "people", "figure", "standing", "casual", "pockets", "scale figure", "entourage", "previs"],
  description: "A stylised low-poly adult standing at ease with both hands in trouser pockets: elbows bent, one foot slightly ahead. 1.75 m by default, facing -Y, feet on z = 0. A figure of about 130 faces, no likeness.",
  defaults: { top: "sage", bottom: "clothKhaki", hair: "hairBlack" },
  unit: [0.3234, 0.2149, 1],
  variants: {
    default: { params: {}, requests: ["a man standing with his hands in his pockets", "a casual standing figure, hands in pockets", "a scale person standing relaxed"] },
    jacket: { params: { top: "charcoal", bottom: "postalBlue", skin: "skinBrown", hair: "hairBlack", height: 1.82 }, requests: ["a tall person in a dark jacket, hands in pockets", "a 1.82 m standing figure with hands in his pockets"] },
    light: { params: { top: "white", bottom: "clothDenim", skin: "skinFair", hair: "hairRed", height: 1.65 }, requests: ["a person in a white shirt standing with hands in pockets", "a 1.65 m figure standing casually"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", arms: { L: POCKET_ARM, R: POCKET_ARM }, legs: { R: [3, 0] } })],
});
