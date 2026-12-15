import { assemble } from "../../../kit/model.mjs";
import { FENCE_POST_SPACING } from "../../../kit/dimensions.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";

const POST = 0.1;
const RAIL = { depth: 0.04, height: 0.14, topInset: 0.04 }; // 1x6 rails nailed to the front of the posts, the top one just below the post tops

export const meta = {
  id: "post-and-rail-fence",
  name: "Post and rail fence",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["fence", "post and rail", "paddock", "ranch", "rail fence", "farm", "boundary"],
  description: "A post and rail fence: square posts every 2.44 m with two to four horizontal rails nailed to the front. 4.88 m long and 1.2 m tall with three rails by default; a low two-rail and a white four-rail paddock fence are the variants.",
  params: {
    length: { default: 4.88, min: 1.2, max: 20, unit: "m" },
    height: { default: 1.2, min: 0.6, max: 1.8, unit: "m" },
    rails: { default: 3, min: 2, max: 4, unit: "rails" },
    wood: OUTDOOR_WOOD_PARAM,
  },
  size: (p) => [p.length, POST + RAIL.depth, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a post and rail fence", "a 4.88 m three-rail fence", "a ranch style rail fence"] },
  low: { params: { height: 0.9, rails: 2, wood: "pine" }, requests: ["a low two-rail fence", "a 90 cm pine rail fence"] },
  paddock: { params: { height: 1.5, rails: 4, wood: "paintedWhite", length: 7.32 }, requests: ["a white four-rail paddock fence", "a horse paddock fence, 7.3 m long"] },
};

export const build = (input) => assemble(meta, input, (k, { length: L, height: H, rails, wood }) => {
  const bays = Math.max(1, Math.round(L / FENCE_POST_SPACING));
  const frontY = -POST / 2 - RAIL.depth / 2, top = H - RAIL.topInset - RAIL.height, gap = (top - 0.1) / (rails - 1);
  return [
    k.group("Posts", ...Array.from({ length: bays + 1 }, (_, i) => k.box("Post", { at: [-L / 2 + POST / 2 + (i * (L - POST)) / bays, 0, 0], size: [POST, POST, H], mat: wood }))),
    k.group("Rails", ...Array.from({ length: rails }, (_, i) => k.box(`Rail ${i + 1}`, { at: [0, frontY, 0.1 + i * gap], size: [L, RAIL.depth, RAIL.height], mat: wood }))),
  ];
});
