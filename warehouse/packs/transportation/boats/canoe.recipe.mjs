import { assemble } from "../../../kit/model.mjs";
import { BOAT_COLOURS } from "../../../kit/dimensions.mjs";
import { hull, thwarts, paddle } from "../../../kit/boats.mjs";

const SPEC = { profile: "pointed", W: 0.85, depth: 0.38, flare: 1.2, wall: 0.02, floor: 0.05, inset: 0.05 };
const THWART_AT = [-0.2, 0, 0.2]; // fractions of the length from the middle
const SEAT_TOP = 0.28;
const PADDLE = { length: 1.4, x: 0.12, z: 0.3 };

export const meta = {
  id: "canoe",
  name: "Canoe",
  category: "Transportation",
  pack: "Boats",
  tags: ["boat", "canoe", "paddle", "lake", "river", "camping", "previs"],
  description: "A generic open canoe: a slim pointed hull 4.9 m long, 0.85 m wide and 0.38 m deep with a rolled gunwale, three wooden thwarts and a pair of single paddles. Its keel rests on z = 0 (put it 10 cm into the water for the waterline, or on the ground or a roof rack). No logos.",
  params: { length: { default: 4.9, min: 4.2, max: 5.5, unit: "m" }, color: { default: "carGreen", options: BOAT_COLOURS } },
  size: (p) => [SPEC.W, p.length, SPEC.depth],
};

export const variants = {
  default: { params: {}, requests: ["a canoe", "a green canoe with paddles", "an open canoe, 4.9 m long"] },
  red: { params: { color: "carRed" }, requests: ["a red canoe", "a red canoe for a lakeside scene"] },
  short: { params: { length: 4.3, color: "carYellow" }, requests: ["a short yellow canoe, 4.3 m", "a 14 ft canoe"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color }) => {
  const spec = { ...SPEC, L: length };
  return [
    hull(k, { ...spec, mat: color }),
    thwarts(k, { ys: THWART_AT.map((f) => f * length), top: SEAT_TOP, hullSpec: spec }),
    k.group("Paddles", ...[-1, 1].map((s) => paddle(k, { x: s * PADDLE.x, y: s * 0.7, z: PADDLE.z, length: PADDLE.length, double: false }))),
  ];
});
