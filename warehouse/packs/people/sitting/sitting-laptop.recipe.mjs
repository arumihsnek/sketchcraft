import { armReach, figure, personRecipe, seatParam, seatedSize } from "../../../kit/figures.mjs";

const LAPTOP = { base: [0.32, 0.23, 0.02], screen: [0.32, 0.012, 0.22], open: 12, below: 0.05 }; // the screen leans back this many degrees; the base sits this far under the hands
const TYPING_ARM = [24, 96];

export const { meta, variants, build } = personRecipe({
  id: "sitting-laptop", name: "Sitting with a laptop", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "laptop", "computer", "working", "scale figure", "previs"],
  description: "A stylised low-poly adult sitting with a laptop open on the lap, hands on the keyboard: the thighs rest at seat height (0.45 m by default, set with `seat`) so it drops onto a chair, sofa edge or bench. 1.75 m standing, facing -Y. About 180 faces, no likeness or brand.",
  defaults: { top: "sage", bottom: "clothDenim", skin: "skinBrown", hair: "hairBlack" },
  extraParams: seatParam(),
  size: seatedSize(0.3234, { forward: (H) => armReach(H, { arm: TYPING_ARM }) + LAPTOP.base[1] / 2 + LAPTOP.screen[2] * Math.sin((LAPTOP.open * Math.PI) / 180) + LAPTOP.screen[1] / 2 }),
  variants: {
    default: { params: {}, requests: ["a person sitting with a laptop", "a seated figure typing on a laptop", "someone working on a laptop on their lap"] },
    teal: { params: { top: "clothTeal", bottom: "charcoal", skin: "skinFair", hair: "hairRed", height: 1.64 }, requests: ["a person in teal with a laptop", "a 1.64 m seated figure on a laptop"] },
    sofa: { params: { seat: 0.4, top: "white", bottom: "postalBlue", skin: "skinTan", hair: "hairBrown", height: 1.8 }, requests: ["a person on a sofa with a laptop, seat 40 cm", "a 1.8 m figure working on a laptop"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", seat: p.seat, arms: { L: TYPING_ARM, R: TYPING_ARM },
    props: ({ hands }) => {
      const [, y, z] = hands.R, baseZ = z - LAPTOP.below, backY = y - LAPTOP.base[1] / 2;
      return [k.group("Laptop",
        k.box("Base", { at: [0, y, baseZ], size: LAPTOP.base, mat: "steel" }),
        k.box("Screen", { at: [0, backY, baseZ + LAPTOP.base[2]], size: LAPTOP.screen, mat: "black", rot: { center: [0, backY, baseZ + LAPTOP.base[2]], axis: [1, 0, 0], angle: LAPTOP.open } }))];
    },
  })],
});
