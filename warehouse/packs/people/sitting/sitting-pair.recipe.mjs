import { figure, personRecipe, seatParam, seatedSize } from "../../../kit/figures.mjs";
import { CLOTHING_COLOURS, FIGURE, PERSON } from "../../../kit/dimensions.mjs";

const SPACING = 0.34; // between the two figures' middles (a fraction of the height)
const LAP_ARM = [12, 78];
const COMPANION = { height: 0.93, bottom: "clothDenim", skin: "skinBrown", hair: "hairBlack" };

export const { meta, variants, build } = personRecipe({
  id: "sitting-pair", name: "Two people sitting side by side", pack: "Sitting",
  tags: ["person", "people", "figure", "sitting", "seated", "pair", "couple", "bench", "sofa", "scale figure", "previs"],
  description: "Two stylised low-poly adults sitting side by side, about 0.6 m apart, hands in their laps: the thighs rest at seat height (0.45 m by default, set with `seat`) so the pair drops onto a bench or loveseat 1.2 m wide or more. The first is 1.75 m standing, the second 7 percent shorter. Centred, facing -Y. About 270 faces, no likeness.",
  defaults: { top: "clothTeal", bottom: "charcoal", skin: "skinFair", hair: "hairBrown" },
  extraParams: { ...seatParam(), top2: { default: "clothMustard", options: CLOTHING_COLOURS } },
  size: seatedSize(0.652, { behind: (PERSON.adult.headD / 2 + FIGURE.longHair.depth) * COMPANION.height }),
  variants: {
    default: { params: {}, requests: ["two people sitting side by side", "a couple sitting on a bench", "a pair of seated figures"] },
    red: { params: { top: "signalRed", top2: "white", bottom: "black", skin: "skinTan", hair: "hairBlack", height: 1.8 }, requests: ["two friends sitting on a bench, one in red", "a pair of people seated side by side, 1.8 m and a bit shorter"] },
    sofa: { params: { seat: 0.42, top: "postalBlue", top2: "clothPlum", bottom: "clothKhaki", skin: "skinDeep", hair: "hairGrey", height: 1.7 }, requests: ["two people sitting on a sofa, seat 42 cm", "a couple seated on a loveseat"] },
  },
  parts: (k, p, o) => {
    const gap = (SPACING * p.height) / 2;
    return [
      figure(k, { ...o, name: "Person 1", seat: p.seat, at: [-gap, 0], arms: { L: LAP_ARM, R: LAP_ARM } }),
      figure(k, { ...o, ...COMPANION, H: p.height * COMPANION.height, top: p.top2, name: "Person 2", seat: p.seat, at: [gap, 0], longHair: true, arms: { L: LAP_ARM, R: LAP_ARM } }),
    ];
  },
});
