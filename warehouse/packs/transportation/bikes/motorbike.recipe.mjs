import { assemble } from "../../../kit/model.mjs";
import { BIKE_COLOURS } from "../../../kit/dimensions.mjs";
import { bikeWheel, handlebars, tube, tubePair } from "../../../kit/bikes.mjs";

const WHEEL = { r: 0.32, w: 0.12, front: -0.72, rear: 0.72 };
const ENGINE = { size: [0.24, 0.5, 0.35], y: 0.05, z: 0.28 };
const TANK = { width: 0.28, outline: [[-0.5, 0.65], [-0.45, 0.92], [-0.05, 0.97], [0.15, 0.85], [0.15, 0.65]] };
const SEAT = { size: [0.3, 0.75, 0.1], y: 0.55, z: 0.82 };
const TAIL = { size: [0.26, 0.3, 0.12], y: 1.0, z: 0.78 };
const SWINGARM = { pivot: [0.3, 0.4], x: 0.1, t: 0.04 };
const FORK = { top: [-0.45, 1.0], x: 0.1, t: 0.045 };
const BARS = { width: 0.78, at: [-0.42, 1.08] };
const HEADLIGHT = { r: 0.1, h: 0.12, y: -0.58, z: 0.92 };
const FENDER = { size: [0.14, 0.5, 0.02], z: 0.7 };
const EXHAUST = { from: [-0.1, 0.28], to: [1.0, 0.38], x: 0.19, t: 0.09 };
const TAILLIGHT = { size: [0.14, 0.03, 0.06], z: 0.86 };
const PEG = { size: [0.1, 0.05, 0.03], x: 0.22, y: 0.3, z: 0.3 };
const SIZE = [BARS.width, TAIL.y + TAIL.size[1] / 2 - (WHEEL.front - WHEEL.r), BARS.at[1] + 0.03];

export const meta = {
  id: "motorbike",
  name: "Motorbike",
  category: "Transportation",
  pack: "Bikes",
  tags: ["motorbike", "motorcycle", "motor bike", "standard", "road bike", "bike", "previs"],
  description: "A generic standard motorbike: fat tyres, a tank over a block engine, a long seat, telescopic fork, swing arm, a round headlight, wide bars and a side exhaust. About 2.2 m long and 1.1 m tall. No logos.",
  params: { color: { default: "carRed", options: BIKE_COLOURS } },
  size: () => SIZE,
};

export const variants = {
  default: { params: {}, requests: ["a motorbike", "a red motorcycle", "a standard motorbike with a round headlight"] },
  black: { params: { color: "carBlack" }, requests: ["a black motorbike", "a black motorcycle"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue motorbike", "a blue motorcycle for a street scene"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => [
  bikeWheel(k, "Front wheel", { y: WHEEL.front, r: WHEEL.r, w: WHEEL.w, hub: WHEEL.w + 0.02 }),
  bikeWheel(k, "Rear wheel", { y: WHEEL.rear, r: WHEEL.r, w: WHEEL.w, hub: WHEEL.w + 0.02 }),
  k.box("Engine", { at: [0, ENGINE.y, ENGINE.z], size: ENGINE.size, mat: "castIron" }),
  k.prism("Tank", { across: "x", c: 0, width: TANK.width, outline: TANK.outline, mat: color }),
  k.box("Seat", { at: [0, SEAT.y, SEAT.z], size: SEAT.size, mat: "black" }),
  k.box("Tail", { at: [0, TAIL.y, TAIL.z], size: TAIL.size, mat: color }),
  tubePair(k, "Swing arm", SWINGARM.pivot, [WHEEL.rear, WHEEL.r], { x: SWINGARM.x, t: SWINGARM.t, mat: "steel" }),
  tubePair(k, "Fork", [WHEEL.front, WHEEL.r], FORK.top, { x: FORK.x, t: FORK.t, mat: "chrome" }),
  k.box("Front fender", { at: [0, WHEEL.front, FENDER.z], size: FENDER.size, mat: color }),
  k.cyl("Headlight", { at: [0, HEADLIGHT.y, HEADLIGHT.z], r: HEADLIGHT.r, h: HEADLIGHT.h, axis: "y", mat: "lampClear" }),
  handlebars(k, BARS.at, { type: "flat", barW: BARS.width }),
  tube(k, "Exhaust", EXHAUST.from, EXHAUST.to, { c: EXHAUST.x, t: EXHAUST.t, mat: "chrome" }),
  k.box("Tail light", { at: [0, TAIL.y + TAIL.size[1] / 2 - TAILLIGHT.size[1] / 2, TAILLIGHT.z], size: TAILLIGHT.size, mat: "tailLamp" }),
  k.group("Foot pegs", ...[-1, 1].map((s) => k.box(s < 0 ? "Left" : "Right", { at: [s * PEG.x, PEG.y, PEG.z], size: PEG.size, mat: "steel" }))),
]);
