import { assemble } from "../../../kit/model.mjs";

const POST_RADIUS = 0.08;
const RAIL_RADIUS = 0.05;
const RAIL_OFFSET = 0.045; // rails alternate this far in front of and behind the line of posts, as split rails zig-zag past each post
const SECTION = 3.05; // 10 ft rails, one section between posts
const WOODS = { cedar: "cedar", pine: "pine", weathered: "walnut" };

export const meta = {
  id: "split-rail-fence",
  name: "Split rail fence",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["fence", "split rail", "rustic", "log fence", "farm", "ranch", "boundary", "rail fence"],
  description: "A rustic split-rail fence: round posts every 3 m with two or three round rails lying alternately in front of and behind them. 6.1 m long and 1.2 m tall with three rails by default; a two-rail low version and a weathered one.",
  params: {
    length: { default: 6.1, min: 1.5, max: 24, unit: "m" },
    height: { default: 1.2, min: 0.7, max: 1.6, unit: "m" },
    rails: { default: 3, min: 2, max: 4, unit: "rails" },
    wood: { default: "cedar", options: Object.keys(WOODS) },
  },
  size: (p) => [p.length, 2 * (RAIL_OFFSET + RAIL_RADIUS), p.height],
};

export const variants = {
  default: { params: {}, requests: ["a split rail fence", "a rustic 6 m three-rail log fence", "a ranch split-rail fence"] },
  low: { params: { height: 0.8, rails: 2, length: 3.05, wood: "pine" }, requests: ["a low two-rail split fence", "a short 3 m split rail section"] },
  weathered: { params: { wood: "weathered", rails: 4, height: 1.4 }, requests: ["a weathered four-rail split fence", "an old grey split rail fence"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, height: H, rails, wood }) => {
  const mat = WOODS[wood], bays = Math.max(1, Math.round(L / SECTION)), gap = (H - 0.15 - RAIL_RADIUS) / (rails - 1);
  return [
    k.group("Posts", ...Array.from({ length: bays + 1 }, (_, i) => k.cyl("Post", { at: [-L / 2 + POST_RADIUS + (i * (L - 2 * POST_RADIUS)) / bays, 0, 0], r: POST_RADIUS, h: H, mat }))),
    k.group("Rails", ...Array.from({ length: rails }, (_, i) => k.cyl(`Rail ${i + 1}`, { at: [-L / 2, (i % 2 ? 1 : -1) * RAIL_OFFSET, 0.15 + i * gap], r: RAIL_RADIUS, h: L, axis: "x", mat }))),
  ];
});
