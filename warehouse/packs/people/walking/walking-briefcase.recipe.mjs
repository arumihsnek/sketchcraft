import { armCentre, carried, figure, personRecipe, POSES, swapSides } from "../../../kit/figures.mjs";
import { HELD } from "../../../kit/dimensions.mjs";

const CASE_COLOURS = ["leather", "black", "charcoal", "clothRust"];
const GRIP = { L: [-18, -10] }; // the free arm swings; the briefcase arm hangs

export const { meta, variants, build } = personRecipe({
  id: "walking-briefcase", name: "Walking with a briefcase", pack: "Walking",
  tags: ["person", "people", "figure", "walking", "commuter", "briefcase", "office", "pedestrian", "scale figure", "previs"],
  description: "A stylised low-poly commuter striding along in a suit-coloured outfit with a briefcase in the right hand. 1.75 m by default, facing -Y, feet on z = 0. About 170 faces, no likeness or brand.",
  defaults: { top: "charcoal", bottom: "charcoal", skin: "skinFair", hair: "hairBlack" },
  extraParams: { briefcase: { default: "leather", options: CASE_COLOURS } },
  size: (p) => [(0.3234 / 2 + armCentre()) * p.height + HELD.briefcase[0] / 2, 0.5337 * p.height, 0.9709 * p.height],
  variants: {
    default: { params: {}, requests: ["a commuter walking with a briefcase", "a person in a suit walking to work", "a businessman striding with a briefcase"] },
    navy: { params: { top: "postalBlue", bottom: "postalBlue", briefcase: "black", skin: "skinTan", hair: "hairBrown", height: 1.8 }, requests: ["a person in a navy suit with a black briefcase", "a 1.8 m commuter walking"] },
    light: { params: { top: "white", bottom: "clothKhaki", briefcase: "clothRust", skin: "skinBrown", hair: "hairBlack", height: 1.66 }, requests: ["a person in a white shirt carrying a briefcase", "a 1.66 m office worker walking"] },
  },
  parts: (k, p, o) => [figure(k, {
    ...o, name: "Person", ...swapSides(POSES.walk), arms: { ...swapSides(POSES.walk).arms, R: [4, 8], ...GRIP },
    props: ({ hands }) => [carried(k, "Briefcase", { hand: hands.R, size: HELD.briefcase, mat: p.briefcase, handleMat: "black" })],
  })],
});
