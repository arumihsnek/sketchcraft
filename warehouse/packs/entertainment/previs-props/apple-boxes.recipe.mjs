import { assemble } from "../../../kit/model.mjs";
import { APPLE_BOX } from "../../../kit/dimensions.mjs";

const KINDS = ["full", "half", "quarter", "pancake", "set"];
const SET = ["full", "half", "quarter", "pancake"]; // a nested set stacked from the tallest box up
const HAND_HOLE = { width: 0.14, height: 0.03, depth: 0.03, minBoxHeight: 0.1 }; // cut into the front of a box tall enough to take one
const FINISHES = ["birchPly", "black", "paintedWhite"];
const layersOf = ({ kind, stack }) => (kind === "set" ? SET : Array(stack).fill(kind)).map((name) => APPLE_BOX.height[name]);

export const meta = {
  id: "apple-boxes",
  name: "Apple boxes",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "apple box", "grip", "riser", "previs", "set", "box"],
  description: "Film apple boxes, 50.8 x 30.5 cm: a full box (20 cm tall), a half (10 cm), a quarter (5 cm), a pancake (2.5 cm) or a stacked set of all four. Full and half boxes have a hand hole in the front. Stack up to four of one kind; pick plywood, black or white.",
  params: {
    kind: { default: "full", options: KINDS },
    stack: { default: 1, min: 1, max: 4, unit: "boxes" },
    finish: { default: "birchPly", options: FINISHES },
  },
  size: (p) => [APPLE_BOX.length, APPLE_BOX.width, layersOf(p).reduce((a, b) => a + b, 0)],
};

export const variants = {
  default: { params: {}, requests: ["an apple box", "a full apple box for a film set", "a 20 cm apple box"] },
  half: { params: { kind: "half" }, requests: ["a half apple box", "a 10 cm apple box riser"] },
  quarter: { params: { kind: "quarter", finish: "black" }, requests: ["a quarter apple box", "a black 5 cm apple box"] },
  stacked: { params: { stack: 3 }, requests: ["three apple boxes stacked", "a stack of 3 full apple boxes"] },
  set: { params: { kind: "set", finish: "paintedWhite" }, requests: ["a set of apple boxes: full, half, quarter and pancake", "a nested stack of white apple boxes"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  let z = 0;
  return layersOf(p).map((h, i) => {
    const at = [0, 0, z], size = [APPLE_BOX.length, APPLE_BOX.width, h];
    z += h;
    if (h < HAND_HOLE.minBoxHeight) return k.box(`Box ${i + 1}`, { at, size, mat: p.finish });
    const mid = h / 2 - HAND_HOLE.height / 2, cut = { u: [APPLE_BOX.length / 2 - HAND_HOLE.width / 2, APPLE_BOX.length / 2 + HAND_HOLE.width / 2], v: [mid, mid + HAND_HOLE.height], depth: HAND_HOLE.depth };
    return k.relief(`Box ${i + 1}`, { at, size, face: "front", cuts: [cut], mat: p.finish });
  });
});
