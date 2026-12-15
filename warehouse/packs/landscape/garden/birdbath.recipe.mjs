import { assemble } from "../../../kit/model.mjs";

const BASE = { height: 0.06, radiusShare: 0.6 }; // the plinth: its height, and its radius as a share of the bowl radius
const STEM = { foot: 0.1, top: 0.07 }; // the column's radii at the foot and at the bowl, in metres
const BOWL = { cup: 0.07, rim: 0.05, depth: 0.04, inset: 0.035 }; // the cup under the rim, the rim ring, and the water recess
const FINISH = { stone: "stone", concrete: "concrete", terracotta: "terracotta" };

export const meta = {
  id: "birdbath",
  name: "Birdbath",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "birdbath", "bird bath", "pedestal", "water", "stone", "ornament", "backyard"],
  description: "A pedestal birdbath: a round plinth, a tapering column, and a shallow bowl with water. 75 cm tall with a 50 cm bowl by default, in stone, concrete or terracotta.",
  params: {
    height: { default: 0.75, min: 0.4, max: 1.2, unit: "m" },
    bowl: { default: 0.5, min: 0.3, max: 0.8, unit: "m" },
    finish: { default: "stone", options: Object.keys(FINISH) },
  },
  size: (p) => [p.bowl, p.bowl, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a birdbath", "a stone bird bath on a pedestal", "a 75 cm garden birdbath"] },
  tall: { params: { height: 1, bowl: 0.45, finish: "concrete" }, requests: ["a tall concrete birdbath, 1 m", "a slim pedestal bird bath"] },
  low: { params: { height: 0.5, bowl: 0.6, finish: "terracotta" }, requests: ["a low terracotta bird bath, 60 cm bowl", "a wide shallow birdbath for the border"] },
};

export const build = (input) => assemble(meta, input, (k, { height: H, bowl, finish }) => {
  const mat = FINISH[finish], r = bowl / 2, rimZ = H - BOWL.rim, cupZ = rimZ - BOWL.cup, baseR = Math.min(r, Math.max(STEM.foot * 1.8, r * BASE.radiusShare));
  return [
    k.cyl("Plinth", { at: [0, 0, 0], r: baseR, h: BASE.height, mat }),
    k.frustum("Column", { at: [0, 0, BASE.height], r1: STEM.foot, r2: STEM.top, h: cupZ - BASE.height, mat }),
    k.frustum("Cup", { at: [0, 0, cupZ], r1: STEM.top, r2: r, h: BOWL.cup, mat }),
    k.cyl("Rim", { at: [0, 0, rimZ], r, h: BOWL.rim, mat, top: [{ type: "recess", inset: BOWL.inset, depth: BOWL.depth, floor: "water" }] }),
  ];
});
