import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS } from "../../../kit/dimensions.mjs";
import { hull, thwarts, paddle } from "../../../kit/boats.mjs";

const SPEC = { profile: "skiff", W: 1.35, depth: 0.5 };
const THWART_AT = [-0.25, 0.1, 0.45]; // as fractions of the length from the middle
const SEAT_TOP = 0.3; // thwarts sit this high above the keel
const OAR = { length: 2.1, x: 0.55, z: 0.36 };

export const meta = {
  id: "rowboat",
  name: "Rowboat",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "rowboat", "skiff", "oars", "dock", "lake", "previs"],
  description: "A generic open rowboat: a flared fibreglass hull 3.6 m long, 1.35 m wide and 0.5 m deep, three wooden thwarts and a pair of oars. Its flat keel rests on z = 0 (set it into the water 15 cm down for the waterline, or leave it on the ground or a trailer). No logos.",
  params: { length: { default: 3.6, min: 3, max: 4.5, unit: "m" }, color: { default: "carWhite", options: BOAT_COLOURS } },
  size: (p) => [SPEC.W, p.length, SPEC.depth],
};

export const variants = {
  default: { params: {}, requests: ["a rowboat", "a white rowing boat with oars", "a small open boat, 3.6 m long"] },
  green: { params: { color: "carGreen" }, requests: ["a green rowboat", "a green rowing boat for a lake scene"] },
  long: { params: { length: 4.5, color: "carBlue" }, requests: ["a long blue rowboat, 4.5 m", "a 15 ft rowing boat"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color }) => {
  const spec = { ...SPEC, L: length };
  return [
    hull(k, { ...spec, mat: color }),
    thwarts(k, { ys: THWART_AT.map((f) => f * length), top: SEAT_TOP, hullSpec: spec }),
    k.group("Oars", ...[-1, 1].map((s) => paddle(k, { x: s * OAR.x, y: 0, z: OAR.z, length: OAR.length, double: false }))),
  ];
});
