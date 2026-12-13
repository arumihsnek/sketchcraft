import { assemble } from "../../../kit/model.mjs";

const BLOCK = { length: 0.4, height: 0.15 }; // a landscape block course: 40 x 15 cm faces
const JOINT = 0.01;
const CAP = 0.05; // capstones along the top
const FINISH = { stone: "stone", concrete: "concrete", brick: "brick" };
const CORE_SETBACK = 0.03; // the dark core stands this far behind the block fronts

export const meta = {
  id: "retaining-wall",
  name: "Garden retaining wall",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "retaining wall", "block wall", "landscape", "stone wall", "terrace", "backyard"],
  description: "A low garden retaining wall of stacked landscape blocks laid in running bond (courses 15 cm tall, 40 cm long blocks, each course shifted half a block) with a flat capstone course. 2.4 m long, 60 cm of blocks and 30 cm thick by default; stone, concrete or brick.",
  params: {
    length: { default: 2.4, min: 0.8, max: 8, unit: "m" },
    height: { default: 0.6, min: 0.15, max: 1.5, unit: "m" },
    depth: { default: 0.3, min: 0.2, max: 0.6, unit: "m" },
    finish: { default: "stone", options: Object.keys(FINISH) },
  },
  size: (p) => [p.length, p.depth, p.height + CAP],
};

export const variants = {
  default: { params: {}, requests: ["a retaining wall", "a 2.4 m low garden wall of stone blocks", "a block retaining wall with capstones"] },
  low: { params: { length: 3, height: 0.3, depth: 0.25, finish: "concrete" }, requests: ["a low concrete block border wall, 3 m", "a 30 cm raised garden edge wall"] },
  tall: { params: { height: 0.9, depth: 0.4, finish: "brick" }, requests: ["a tall brick retaining wall, 90 cm", "a 2.4 m terrace wall in brick"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, height: H, depth: D, finish }) => {
  const mat = FINISH[finish], courses = Math.max(1, Math.round(H / BLOCK.height)), courseH = H / courses, count = Math.max(2, Math.round(L / BLOCK.length)), bw = L / count;
  const course = (c) => {
    const half = c % 2 === 1, spans = half
      ? [[0, bw / 2], ...Array.from({ length: count - 1 }, (_, i) => [bw / 2 + i * bw, bw / 2 + (i + 1) * bw]), [L - bw / 2, L]]
      : Array.from({ length: count }, (_, i) => [i * bw, (i + 1) * bw]);
    return k.group(`Course ${c + 1}`, ...spans.map(([a, b], i) => k.box(`Block ${i + 1}`, { at: [(a + b) / 2 - L / 2, -CORE_SETBACK / 2, c * courseH], size: [b - a - JOINT, D - CORE_SETBACK, courseH - JOINT], mat })));
  };
  return [
    k.box("Core", { at: [0, CORE_SETBACK / 2, 0], size: [L, D - CORE_SETBACK, H], mat: "charcoal" }),
    k.group("Blocks", ...Array.from({ length: courses }, (_, c) => course(c))),
    k.box("Capstones", { at: [0, 0, H], size: [L, D, CAP], mat }),
  ];
});
