import { figure, personRecipe, POSES } from "../../../kit/figures.mjs";

const CHILD = { ratio: 0.62, top: "signalRed", bottom: "postalBlue", skin: "skinTan", hair: "hairBrown" }; // the child's height against the adult's
const SPACING = 0.42; // between the middles (a fraction of the adult's height)
const REACH = [14, 22]; // each arm's reach toward the other's hand
const HANDS = 0.045; // the clasp's thickness

export const { meta, variants, build } = personRecipe({
  id: "walking-hand-in-hand", name: "Adult and child walking hand in hand", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "child", "parent", "family", "hand in hand", "scale figure", "previs"],
  description: "A stylised low-poly adult and a child (62 percent of the adult's height) walking side by side, holding hands, the child on the right. The adult is 1.75 m by default. Centred between them, feet on z = 0. About 290 faces, no likeness.",
  defaults: { top: "clothTeal", bottom: "charcoal", skin: "skinFair", hair: "hairBlack" },
  unit: [0.6857, 0.5337, 0.9709],
  variants: {
    default: { params: {}, requests: ["an adult and a child walking hand in hand", "a parent holding a child's hand", "a family of two walking"] },
    yellow: { params: { top: "clothMustard", bottom: "clothDenim", skin: "skinBrown", hair: "hairBlack", height: 1.68 }, requests: ["a parent in yellow walking with a kid", "a 1.68 m adult holding a child's hand"] },
    tall: { params: { top: "sage", bottom: "black", skin: "skinTan", hair: "hairBrown", height: 1.85 }, requests: ["a tall adult walking hand in hand with a child", "a 1.85 m parent with a small child"] },
  },
  parts: (k, p, o) => {
    const kid = { ...o, H: p.height * CHILD.ratio, kid: true, top: CHILD.top, bottom: CHILD.bottom, skin: CHILD.skin, hair: CHILD.hair };
    const gap = (SPACING * p.height) / 2;
    let adultHand, childHand; // each figure reports its hand through `props`, so the clasp can join them
    const parts = [
      figure(k, { ...o, name: "Adult", at: [-gap, 0], ...POSES.walk, arms: { ...POSES.walk.arms, R: REACH }, props: ({ hands }) => { adultHand = hands.R; return []; } }),
      figure(k, { ...kid, name: "Child", at: [gap, 0], ...POSES.walk, arms: { ...POSES.walk.arms, L: REACH }, props: ({ hands }) => { childHand = hands.L; return []; } }),
    ];
    return [...parts, k.beam("Joined hands", { across: "y", c: (adultHand[1] + childHand[1]) / 2, width: HANDS, from: [adultHand[0], adultHand[2]], to: [childHand[0], childHand[2]], t: HANDS, mat: o.skin })];
  },
});
