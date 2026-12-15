import { assemble } from "../../../kit/model.mjs";
import { ironPanel } from "../../../kit/fences.mjs";

const POST = { size: 0.25, capSize: 0.32, capHeight: 0.06, extra: 0.15 }; // gate posts stand this much taller than the leaves
const CENTRE_GAP = 0.04;
const LIFT = 0.1; // the leaves swing clear of the ground
const POST_MATS = { brick: "brick", stone: "stone", concrete: "concrete" };
const LEAF_COLOURS = { black: "castIron", white: "paintedWhite", green: "parkGreen" };

export const meta = {
  id: "double-driveway-gate",
  name: "Double driveway gate",
  category: "Landscape",
  pack: "Fences and gates",
  tags: ["gate", "driveway", "double gate", "iron gate", "entrance", "swing gate", "wrought iron", "estate"],
  description: "A pair of swing gates across a driveway: two wrought-iron leaves with spear-topped pickets hung between square masonry posts with cap stones. 3.6 m of opening and 1.6 m tall leaves by default; a 3 m and a 4.8 m opening in other finishes.",
  params: {
    opening: { default: 3.6, min: 2.4, max: 6, unit: "m" },
    height: { default: 1.6, min: 1.2, max: 2.2, unit: "m" },
    posts: { default: "brick", options: Object.keys(POST_MATS) },
    leaves: { default: "black", options: Object.keys(LEAF_COLOURS) },
  },
  size: (p) => [p.opening + POST.size + POST.capSize, POST.capSize, p.height + LIFT + POST.extra + POST.capHeight],
};

export const variants = {
  default: { params: {}, requests: ["a double driveway gate", "a 3.6 m wrought iron driveway gate with brick posts", "a pair of black iron entrance gates"] },
  narrow: { params: { opening: 3, height: 1.4, posts: "stone", leaves: "green" }, requests: ["a 3 m green double gate with stone piers", "a narrow driveway gate pair"] },
  wide: { params: { opening: 4.8, height: 1.8, posts: "concrete", leaves: "white" }, requests: ["a wide 4.8 m white driveway gate", "a tall white estate gate with concrete posts"] },
};

export const build = (input) => assemble(meta, input, (k, { opening: O, height: H, posts, leaves }) => {
  const leafW = (O - CENTRE_GAP) / 2, postH = H + LIFT + POST.extra, postX = O / 2 + POST.size / 2;
  return [
    k.group("Posts", ...[-1, 1].map((s) => k.group("Post",
      k.box("Shaft", { at: [s * postX, 0, 0], size: [POST.size, POST.size, postH], mat: POST_MATS[posts] }),
      k.box("Cap", { at: [s * postX, 0, postH], size: [POST.capSize, POST.capSize, POST.capHeight], mat: "stone" })))),
    k.group("Leaves", ...[-1, 1].map((s) => ironPanel(k, { name: "Leaf", at: [s * (CENTRE_GAP / 2 + leafW / 2), 0, LIFT], width: leafW, height: H, mat: LEAF_COLOURS[leaves] }))),
  ];
});
