import { figure, personRecipe, POSES, swapSides } from "../../../kit/figures.mjs";
import { CLOTHING_COLOURS } from "../../../kit/dimensions.mjs";

const SPACING = 0.36; // between the two walkers' middles (a fraction of the height)
const COMPANION = { height: 0.93, bottom: "clothDenim", skin: "skinBrown", hair: "hairBlack" };

export const { meta, variants, build } = personRecipe({
  id: "walking-couple", name: "Two people walking", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "pair", "couple", "pedestrians", "scale figure", "entourage", "previs"],
  description: "Two stylised low-poly adults walking side by side, about 0.63 m apart and in step (opposite feet forward). The first is 1.75 m by default, the second 7 percent shorter with longer hair. Centred between them, feet on z = 0. About 290 faces, no likeness.",
  defaults: { top: "clothTeal", bottom: "charcoal", skin: "skinFair", hair: "hairBrown" },
  extraParams: { top2: { default: "clothMustard", options: CLOTHING_COLOURS } },
  unit: [0.672, 0.5337, 0.9709],
  variants: {
    default: { params: {}, requests: ["two people walking together", "a couple walking side by side", "a pair of pedestrians"] },
    green: { params: { top: "parkGreen", top2: "white", bottom: "black", skin: "skinTan", height: 1.8 }, requests: ["two friends walking, one in green", "a couple strolling, 1.8 m and a bit shorter"] },
    red: { params: { top: "signalRed", top2: "postalBlue", bottom: "clothKhaki", skin: "skinDeep", hair: "hairBlack", height: 1.7 }, requests: ["two people in red and blue walking", "a pair of walkers for a street scene"] },
  },
  parts: (k, p, o) => {
    const gap = (SPACING * p.height) / 2;
    return [
      figure(k, { ...o, name: "Person 1", at: [-gap, 0], ...POSES.walk }),
      figure(k, { ...o, ...COMPANION, H: p.height * COMPANION.height, top: p.top2, name: "Person 2", at: [gap, 0], longHair: true, ...swapSides(POSES.walk) }),
    ];
  },
});
