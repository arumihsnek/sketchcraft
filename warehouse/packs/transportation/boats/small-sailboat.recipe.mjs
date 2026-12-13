import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS } from "../../../kit/dimensions.mjs";
import { hull, thwarts } from "../../../kit/boats.mjs";

const SPEC = { profile: "skiff", W: 1.6, depth: 0.55, wall: 0.04 };
const MAST = { y: -0.7, size: 0.07, height: 5.4, base: 0.08 };
const BOOM = { z: 0.95, length: 2.0, size: 0.05 };
const SAIL_T = 0.012;
const JIB = { foot: 0.7, head: 4.8, bowSetback: 0.15 };
const THWART_AT = [-0.05, 0.18];
const SEAT_TOP = 0.32;
const TILLER = { length: 0.9, z: 0.55, size: 0.04 };
const SAIL_COLOURS = ["white", "signalRed", "postalBlue", "clothMustard", "linen"];

export const meta = {
  id: "small-sailboat",
  name: "Small sailboat",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "sailboat", "sailing dinghy", "mast", "sail", "lake", "harbour", "previs"],
  description: "A generic sailing dinghy: a 4.2 m open hull 1.6 m wide, a 5.4 m mast, a boom with a mainsail, a jib, two thwarts and a tiller. The hull's flat keel rests on z = 0 (set it 20 cm into the water for the waterline). No logos or sail numbers.",
  params: { color: { default: "carWhite", options: BOAT_COLOURS }, sail: { default: "white", options: SAIL_COLOURS } },
  size: () => [SPEC.W, 4.2, MAST.height],
};

export const variants = {
  default: { params: {}, requests: ["a small sailboat", "a white sailing dinghy with a mainsail and jib", "a little sailboat with a mast"] },
  red: { params: { sail: "signalRed", color: "carBlue" }, requests: ["a sailboat with a red sail", "a blue sailing dinghy with a red mainsail"] },
  cream: { params: { sail: "linen", color: "carGreen" }, requests: ["a green sailboat with cream sails", "a traditional little sailboat with a cream sail"] },
};

export const build = (input) => assemble(meta, input, (k, { color, sail }) => {
  const spec = { ...SPEC, L: 4.2 }, topZ = MAST.height, luff = MAST.y + MAST.size / 2;
  const triangle = (name, outline) => k.prism(name, { across: "x", c: 0, width: SAIL_T, outline, mat: sail });
  return [
    hull(k, { ...spec, mat: color }),
    thwarts(k, { ys: THWART_AT.map((f) => f * spec.L), top: SEAT_TOP, hullSpec: spec }),
    k.box("Mast", { at: [0, MAST.y, MAST.base], size: [MAST.size, MAST.size, MAST.height - MAST.base], mat: "stainless" }),
    k.box("Boom", { at: [0, luff + BOOM.length / 2, BOOM.z], size: [BOOM.size, BOOM.length, BOOM.size], mat: "stainless" }),
    triangle("Mainsail", [[luff, BOOM.z + BOOM.size], [luff, topZ - 0.1], [luff + BOOM.length, BOOM.z + BOOM.size]]),
    triangle("Jib", [[-spec.L / 2 + JIB.bowSetback, JIB.foot], [luff - 0.02, JIB.head], [luff - 0.02, JIB.foot]]),
    k.box("Tiller", { at: [0, spec.L / 2 - TILLER.length / 2, TILLER.z], size: [TILLER.size, TILLER.length, TILLER.size], mat: "teak" }),
  ];
});
