import { assemble } from "../../../kit/model.mjs";

const COURSE = 0.075; // a brick course
const JOINT = 0.008;
const PLINTH = { height: 0.15, flare: 0.04 };
const CAP = { height: 0.06, overhang: 0.04 };
const FINISH = { brick: "brick", stone: "stone", concrete: "concrete" };
const CAPS = ["flat", "pyramid"];
const PYRAMID = { height: 0.14, taper: 0.1 }; // as a share of the cap's width

export const meta = {
  id: "fence-pier",
  name: "Fence pier",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["fence", "pier", "pillar", "gate post", "brick pier", "column", "entrance", "masonry"],
  description: "A masonry pier for a fence or gate: a plinth, a shaft of courses with raked joints, and an overhanging stone cap, flat or with a low pyramid. 40 cm square and 1.8 m tall by default, in brick, stone or concrete.",
  params: {
    width: { default: 0.4, min: 0.25, max: 0.7, unit: "m" },
    height: { default: 1.8, min: 0.8, max: 3, unit: "m" },
    finish: { default: "brick", options: Object.keys(FINISH) },
    cap: { default: "flat", options: CAPS },
  },
  size: (p) => { const w = p.width + 2 * PLINTH.flare, c = p.width + 2 * CAP.overhang; const wide = Math.max(w, c); return [wide, wide, p.height + (p.cap === "pyramid" ? PYRAMID.height : 0)]; },
};

export const variants = {
  default: { params: {}, requests: ["a fence pier", "a 1.8 m brick gate pillar", "a masonry pier with a stone cap"] },
  stone: { params: { finish: "stone", width: 0.5, height: 1.5, cap: "pyramid" }, requests: ["a stone gate pier with a pyramid cap", "a 1.5 m stone pillar for the entrance"] },
  tall: { params: { finish: "concrete", height: 2.4, width: 0.35 }, requests: ["a tall concrete fence pillar, 2.4 m", "a 2.4 m concrete pier"] },
};

export const build = (input) => assemble(meta, input, (k, { width: W, height: H, finish, cap }) => {
  const mat = FINISH[finish], shaftBase = PLINTH.height, shaftTop = H - CAP.height, courses = Math.max(1, Math.round((shaftTop - shaftBase) / COURSE)), courseH = (shaftTop - shaftBase) / courses;
  const capW = W + 2 * CAP.overhang;
  return [
    k.box("Plinth", { at: [0, 0, 0], size: [W + 2 * PLINTH.flare, W + 2 * PLINTH.flare, PLINTH.height], mat }),
    k.box("Core", { at: [0, 0, shaftBase], size: [W - 2 * JOINT, W - 2 * JOINT, shaftTop - shaftBase], mat: "charcoal" }),
    k.slats("Courses", { at: [0, 0, shaftBase], size: [W, W, courseH - JOINT], count: courses, pitch: [0, 0, courseH], mat }),
    k.box("Cap", { at: [0, 0, shaftTop], size: [capW, capW, CAP.height], mat: "stone" }),
    ...(cap === "pyramid" ? [k.plan("Pyramid", { points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (capW / 2 - 0.03), b * (capW / 2 - 0.03)]), z: H, h: PYRAMID.height, taper: PYRAMID.taper, mat: "stone" })] : []),
  ];
});
