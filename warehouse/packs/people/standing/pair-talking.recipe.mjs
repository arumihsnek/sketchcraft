import { figure, personRecipe } from "../../../kit/figures.mjs";
import { CLOTHING_COLOURS } from "../../../kit/dimensions.mjs";

const GAP = 0.36; // the two figures' middles are this far apart (a fraction of the height)
const TURN = 72; // each turns this many degrees from facing the viewer toward the other
const SECOND = { height: 0.93, bottom: "charcoal", skin: "skinBrown", hair: "hairBlack" };
const GESTURE_ARM = [28, 105];
const POCKET_ARM = [4, 38];
const AT_EASE = [8, 55];

export const { meta, variants, build } = personRecipe({
  id: "pair-talking", name: "Two people talking", pack: "Standing",
  tags: ["person", "people", "figure", "standing", "pair", "conversation", "talking", "scale figure", "entourage", "previs"],
  description: "Two stylised low-poly adults standing face to face in conversation about 0.65 m apart, one gesturing with a hand, the other with a hand in a pocket. The first is 1.75 m by default, the second 7 percent shorter; both face the viewer a little. Centred between them, feet on z = 0. About 250 faces, no likeness.",
  defaults: { top: "clothDenim", bottom: "clothKhaki", skin: "skinFair", hair: "hairBrown" },
  extraParams: { top2: { default: "clothPlum", options: CLOTHING_COLOURS } },
  unit: [0.5389, 0.3749, 1],
  variants: {
    default: { params: {}, requests: ["two people talking", "a pair of standing figures in conversation", "two people chatting face to face"] },
    green: { params: { top: "parkGreen", top2: "clothMustard", bottom: "charcoal", skin: "skinTan", height: 1.8 }, requests: ["two friends talking, one in green", "a conversation between two standing people, 1.8 m and a bit shorter"] },
    office: { params: { top: "white", top2: "postalBlue", bottom: "black", skin: "skinDeep", hair: "hairBlack", height: 1.7 }, requests: ["two colleagues chatting", "two people in shirts standing and talking"] },
  },
  parts: (k, p, o) => {
    const gap = GAP * p.height;
    return [
      figure(k, { ...o, name: "Person 1", at: [-gap / 2, 0], facing: TURN, arms: { R: GESTURE_ARM, L: AT_EASE } }),
      figure(k, { ...o, name: "Person 2", H: p.height * SECOND.height, top: p.top2, bottom: SECOND.bottom, skin: SECOND.skin, hair: SECOND.hair, at: [gap / 2, 0], facing: -TURN, arms: { L: POCKET_ARM, R: POCKET_ARM }, longHair: true }),
    ];
  },
});
