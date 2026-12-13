import { armCentre, armReach, figure, personRecipe, POSES } from "../../../kit/figures.mjs";

const PULL_ARM = [-8, -4]; // the right arm trails back, holding the handle
const CASE = { size: [0.4, 0.25, 0.6], lift: 0.05, behind: 0.45, wheel: [0.05, 0.04, 0.05], rod: 0.02, rodOffset: 0.08 };
const FRONT = 0.2823; // how far a walker's leading foot reaches ahead of the middle (a fraction of the height)
const CASE_COLOURS = ["postalBlue", "signalRed", "black", "clothTeal", "charcoal", "clothMustard"];

export const { meta, variants, build } = personRecipe({
  id: "walking-suitcase", name: "Walking with a suitcase", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "suitcase", "luggage", "traveller", "airport", "station", "previs"],
  description: "A stylised low-poly traveller walking and pulling a wheeled suitcase (0.4 x 0.25 x 0.6 m with a telescopic handle; the case colour is an option) behind with the right hand. 1.75 m by default, facing -Y, feet and wheels on z = 0. About 190 faces, no likeness or brand.",
  defaults: { top: "clothMustard", bottom: "clothDenim", skin: "skinTan", hair: "hairBlack" },
  extraParams: { suitcase: { default: "postalBlue", options: CASE_COLOURS } },
  size: (p) => [(0.3234 / 2 + armCentre()) * p.height + CASE.size[0] / 2, FRONT * p.height + CASE.behind + CASE.size[1] / 2 - armReach(p.height, { arm: PULL_ARM }), 0.9709 * p.height],
  variants: {
    default: { params: {}, requests: ["a person pulling a suitcase", "a traveller walking with wheeled luggage", "someone with a rolling suitcase at the airport"] },
    red: { params: { suitcase: "signalRed", top: "white", bottom: "charcoal", skin: "skinFair", hair: "hairBrown", height: 1.66 }, requests: ["a traveller with a red suitcase", "a 1.66 m person pulling a red roller bag"] },
    black: { params: { suitcase: "black", top: "clothTeal", bottom: "black", skin: "skinDeep", hair: "hairBlack", height: 1.82 }, requests: ["a tall traveller with a black suitcase", "a 1.82 m person wheeling a case"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", ...POSES.walk, arms: { ...POSES.walk.arms, R: PULL_ARM },
    props: ({ hands }) => {
      const [x, hy, hz] = hands.R, [w, d, h] = CASE.size, y = hy + CASE.behind, top = CASE.lift + h;
      return [k.group("Suitcase",
        k.box("Case", { at: [x, y, CASE.lift], size: CASE.size, mat: p.suitcase }),
        k.group("Wheels", ...[-1, 1].map((s) => k.box(s < 0 ? "Left" : "Right", { at: [x + s * (w / 2 - CASE.wheel[0]), y + d / 2 - CASE.wheel[1] / 2, 0], size: CASE.wheel, mat: "black" }))),
        k.beam("Handle", { across: "x", c: x, width: CASE.rod, from: [hy, hz], to: [y - CASE.rodOffset, top], t: CASE.rod, mat: "steel" }))];
    },
  })],
});
