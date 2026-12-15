import { figure, personRecipe } from "../../../kit/figures.mjs";

const WAVE_ARM = [150, 172]; // the right arm raised up and forward

export const { meta, variants, build } = personRecipe({
  id: "waving", name: "Standing, waving", pack: "Standing",
  tags: ["person", "people", "figure", "standing", "waving", "greeting", "scale figure", "entourage", "previs"],
  description: "A stylised low-poly adult standing and waving with the right arm raised, the other arm down. 1.75 m by default and 2.1 m to the fingertips, facing -Y, feet on z = 0. About 130 faces, no likeness.",
  defaults: { top: "clothTeal", bottom: "clothKhaki", skin: "skinTan", hair: "hairBlack" },
  unit: [0.3234, 0.2057, 1.2],
  variants: {
    default: { params: {}, requests: ["a person waving", "a standing figure waving hello", "someone waving with one arm up"] },
    red: { params: { top: "signalRed", bottom: "charcoal", skin: "skinFair", hair: "hairBlonde", height: 1.66 }, requests: ["a person in red waving", "a 1.66 m figure waving a greeting"] },
    tall: { params: { top: "white", bottom: "postalBlue", skin: "skinBrown", hair: "hairBlack", height: 1.86 }, requests: ["a tall person waving", "a 1.86 m figure waving with a raised arm"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person", arms: { R: WAVE_ARM } })],
});
