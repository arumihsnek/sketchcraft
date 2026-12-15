import { figure, personRecipe, seatParam, seatedSize } from "../../../kit/figures.mjs";
import { SEATS } from "../../../kit/dimensions.mjs";

const LAP_ARM = [10, 72];

export const { meta, variants, build } = personRecipe({
  id: "sitting-child", name: "Sitting child", pack: "Sitting", kid: true,
  tags: ["person", "people", "child", "kid", "figure", "sitting", "seated", "scale figure", "previs"],
  description: "A stylised low-poly child sitting with hands in the lap: the thighs rest at a child's seat height (0.3 m by default, set with `seat`); on an adult chair at 0.45 m the feet hang clear of the floor. 1.1 m standing, facing -Y. About 150 faces, no likeness.",
  defaults: { top: "clothMustard", bottom: "postalBlue", hair: "hairBrown" },
  extraParams: seatParam(SEATS.child),
  size: seatedSize(0.3355, { kid: true }),
  variants: {
    default: { params: {}, requests: ["a child sitting on a small chair", "a seated kid, seat 30 cm", "a scale figure of a child sitting down"] },
    "adult-chair": { params: { seat: 0.45, top: "signalRed", bottom: "clothDenim", skin: "skinDeep", hair: "hairBlack" }, requests: ["a child sitting on an adult chair with dangling feet", "a kid seated at 45 cm, legs hanging"] },
    older: { params: { height: 1.3, seat: 0.4, top: "parkGreen", bottom: "charcoal", skin: "skinFair", hair: "hairBlonde" }, requests: ["an older child sitting, 1.3 m", "a 9 year old seated on a 40 cm seat"] },
  },
  parts: (k, p, o) => [figure(k, { ...o, name: "Child", seat: p.seat, arms: { L: LAP_ARM, R: LAP_ARM } })],
});
