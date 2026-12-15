import { figure, personRecipe } from "../../../kit/figures.mjs";

export const { meta, variants, build } = personRecipe({
  id: "standing-adult", name: "Standing adult", pack: "Standing",
  tags: ["person", "people", "figure", "standing", "adult", "scale figure", "entourage", "previs"],
  description: "A stylised low-poly standing adult for scale in architecture and previs: arms down, feet together, facing -Y, feet on z = 0. 1.75 m by default (1.55 to 1.9 m), a figure of about 130 faces. No likeness; clothing and skin colours are options.",
  defaults: { top: "clothDenim", bottom: "charcoal" },
  unit: [0.3234, 0.1754, 1],
  variants: {
    default: { params: {}, requests: ["a standing person", "a scale figure of an adult standing", "a person standing, 1.75 m tall"] },
    tall: { params: { height: 1.88, top: "signalRed", bottom: "clothDenim", skin: "skinDeep", hair: "hairBlack" }, requests: ["a tall standing man in a red shirt", "a 1.88 m tall person standing"] },
    short: { params: { height: 1.6, top: "clothTeal", bottom: "black", skin: "skinFair", hair: "hairBlonde" }, requests: ["a shorter adult standing, 1.6 m", "a person in a teal top standing"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Person" })],
});
