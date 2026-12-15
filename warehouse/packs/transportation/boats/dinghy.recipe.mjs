import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS, OUTBOARD } from "../../../kit/dimensions.mjs";
import { hull, thwarts, outboard } from "../../../kit/boats.mjs";

const SPEC = { profile: "blunt", W: 1.4, depth: 0.5 };
const THWART_AT = [-0.12, 0.2];
const SEAT_TOP = 0.3;

export const meta = {
  id: "dinghy",
  name: "Dinghy",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "dinghy", "tender", "pram", "outboard", "harbour", "previs"],
  description: "A generic pram dinghy (a yacht tender): a blunt-bowed, flat-sterned hull 2.4 m long, 1.4 m wide and 0.5 m deep with two thwarts, and an optional small outboard clamped to the transom (it adds 30 cm to the length). The keel rests on z = 0. No logos.",
  params: { length: { default: 2.4, min: 2, max: 3.2, unit: "m" }, color: { default: "carWhite", options: BOAT_COLOURS }, motor: { default: "none", options: ["none", "outboard"] } },
  size: (p) => [SPEC.W, p.length + (p.motor === "outboard" ? OUTBOARD.depth : 0), p.motor === "outboard" ? OUTBOARD.dip + OUTBOARD.leg + OUTBOARD.cowling : SPEC.depth],
};

export const variants = {
  default: { params: {}, requests: ["a dinghy", "a small white pram dinghy", "a yacht tender, 2.4 m"] },
  outboard: { params: { motor: "outboard", color: "carBlue" }, requests: ["a dinghy with an outboard motor", "a blue tender with a small outboard"] },
  large: { params: { length: 3.2, color: "carRed" }, requests: ["a large red dinghy, 3.2 m", "a 10 ft rowing dinghy"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color, motor }) => {
  const spec = { ...SPEC, L: length };
  return [
    hull(k, { ...spec, mat: color }),
    thwarts(k, { ys: THWART_AT.map((f) => f * length), top: SEAT_TOP, hullSpec: spec }),
    ...(motor === "outboard" ? [outboard(k, { y: length / 2, z: 0 })] : []),
  ];
});
