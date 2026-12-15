import { assemble } from "../../../kit/model.mjs";
import { BIKE_COLOURS } from "../../../kit/dimensions.mjs";
import { bikeWheel, handlebars, tubePair } from "../../../kit/bikes.mjs";

const WHEEL = { r: 0.2, w: 0.1, front: -0.62, rear: 0.55 };
const FLOOR = { width: 0.34, from: -0.4, to: 0.1, z: 0.28, thickness: 0.05 };
const BODY = { width: 0.3, outline: [[0.05, 0.28], [0.05, 0.7], [0.9, 0.7], [0.95, 0.55], [0.8, 0.45], [0.3, 0.45], [0.25, 0.28]] };
const SEAT = { width: 0.28, from: 0.1, to: 0.72, z: 0.7, thickness: 0.1 };
const SHIELD = { from: [-0.4, 0.28], to: [-0.3, 1.0], width: 0.36, t: 0.05 };
const FORK = { top: [-0.34, 0.95], x: 0.09, t: 0.035 };
const HEADSET = { size: [0.34, 0.2, 0.15], y: -0.3, z: 0.95 };
const BARS = { width: 0.7, at: [-0.28, 1.05] };
const HEADLIGHT = { r: 0.08, h: 0.05, y: -0.42, z: 0.99 };
const TAILLIGHT = { size: [0.2, 0.03, 0.06], z: 0.6 };
const TAIL_Y = Math.max(...BODY.outline.map((p) => p[0]));
const SIZE = [BARS.width, TAIL_Y - (WHEEL.front - WHEEL.r), HEADSET.z + HEADSET.size[2]];

export const meta = {
  id: "moped",
  name: "Moped",
  category: "Transportation",
  pack: "Bikes",
  tags: ["moped", "scooter", "motor scooter", "vespa style", "motorcycle", "city", "previs"],
  description: "A generic step-through moped (motor scooter): a flat floorboard, a leg shield, a long seat over the rear body, a headlight and wide flat handlebars on two small fat wheels. About 1.8 m long. No logos.",
  params: { color: { default: "carBlue", options: BIKE_COLOURS } },
  size: () => SIZE,
};

export const variants = {
  default: { params: {}, requests: ["a moped", "a blue motor scooter", "a step through scooter with a seat and a leg shield"] },
  red: { params: { color: "carRed" }, requests: ["a red moped", "a red city scooter"] },
  white: { params: { color: "carWhite" }, requests: ["a white moped", "a white motor scooter for a street scene"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => [
  bikeWheel(k, "Front wheel", { y: WHEEL.front, r: WHEEL.r, w: WHEEL.w, hub: WHEEL.w + 0.02 }),
  bikeWheel(k, "Rear wheel", { y: WHEEL.rear, r: WHEEL.r, w: WHEEL.w, hub: WHEEL.w + 0.02 }),
  k.box("Floorboard", { at: [0, (FLOOR.from + FLOOR.to) / 2, FLOOR.z], size: [FLOOR.width, FLOOR.to - FLOOR.from, FLOOR.thickness], mat: color }),
  k.prism("Rear body", { across: "x", c: 0, width: BODY.width, outline: BODY.outline, mat: color }),
  k.box("Seat", { at: [0, (SEAT.from + SEAT.to) / 2, SEAT.z], size: [SEAT.width, SEAT.to - SEAT.from, SEAT.thickness], mat: "black" }),
  k.beam("Leg shield", { across: "x", c: 0, width: SHIELD.width, from: SHIELD.from, to: SHIELD.to, t: SHIELD.t, mat: color }),
  tubePair(k, "Fork", [WHEEL.front, WHEEL.r], FORK.top, { x: FORK.x, t: FORK.t, mat: "steel" }),
  k.box("Headset", { at: [0, HEADSET.y, HEADSET.z], size: HEADSET.size, mat: color }),
  k.cyl("Headlight", { at: [0, HEADLIGHT.y, HEADLIGHT.z], r: HEADLIGHT.r, h: HEADLIGHT.h, axis: "y", mat: "lampClear" }),
  handlebars(k, BARS.at, { type: "flat", barW: BARS.width }),
  k.box("Tail light", { at: [0, TAIL_Y - TAILLIGHT.size[1] / 2, TAILLIGHT.z], size: TAILLIGHT.size, mat: "tailLamp" }),
]);
