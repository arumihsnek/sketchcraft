import { figure, personRecipe } from "../../../kit/figures.mjs";

export const { meta, variants, build } = personRecipe({
  id: "standing-child", name: "Standing child", pack: "Standing", kid: true,
  tags: ["person", "people", "child", "kid", "figure", "standing", "scale figure", "entourage", "previs"],
  description: "A stylised low-poly standing child for scale: a larger head and shorter legs than an adult, arms down. 1.1 m by default (0.9 to 1.4 m), facing -Y, feet on z = 0. About 120 faces, no likeness.",
  defaults: { top: "signalRed", bottom: "clothDenim", hair: "hairBrown" },
  unit: [0.3355, 0.2, 1],
  variants: {
    default: { params: {}, requests: ["a standing child", "a scale figure of a kid, 1.1 m tall", "a small child standing"] },
    toddler: { params: { height: 0.92, top: "clothMustard", bottom: "postalBlue", skin: "skinFair", hair: "hairBlonde" }, requests: ["a toddler standing", "a 0.92 m tall little kid in a yellow top"] },
    older: { params: { height: 1.35, top: "parkGreen", bottom: "charcoal", skin: "skinDeep", hair: "hairBlack" }, requests: ["an older child standing, 1.35 m", "a 10 year old kid in a green top"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Child" })],
});
