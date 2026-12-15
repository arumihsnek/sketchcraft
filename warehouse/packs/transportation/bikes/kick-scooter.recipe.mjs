import { assemble } from "../../../kit/model.mjs";
import { BIKE_COLOURS } from "../../../kit/dimensions.mjs";
import { bikeWheel, handlebars, tube, tubePair } from "../../../kit/bikes.mjs";

const WHEEL = { r: 0.1, w: 0.03, front: -0.42, rear: 0.3 };
const DECK = { width: 0.13, from: -0.3, to: 0.26, z: 0.1, thickness: 0.035 };
const COLUMN = { foot: [-0.42, 0.1], top: [-0.33, 0.95], width: 0.036 };
const BARS = { width: 0.5, z: 0.95 };
const FENDER = { width: 0.07, length: 0.2, z: 0.21 };
const SIZE = [BARS.width, WHEEL.rear - WHEEL.front + 2 * WHEEL.r, COLUMN.top[1] + 0.03];

export const meta = {
  id: "kick-scooter",
  name: "Kick scooter",
  category: "Transportation",
  pack: "Bikes",
  tags: ["scooter", "kick scooter", "push scooter", "kids", "commuter", "cycling", "previs"],
  description: "A generic push scooter: two small wheels, a low deck, a steering column with flat handlebars and a rear mudguard. About 0.9 m long and 1 m tall. No logos.",
  params: { color: { default: "carRed", options: BIKE_COLOURS } },
  size: () => SIZE,
};

export const variants = {
  default: { params: {}, requests: ["a kick scooter", "a red push scooter", "a two wheel kids scooter with a deck"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue kick scooter", "a blue push scooter for a commute"] },
  black: { params: { color: "carBlack" }, requests: ["a black kick scooter", "a black folding style push scooter"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => [
  bikeWheel(k, "Front wheel", { y: WHEEL.front, r: WHEEL.r, w: WHEEL.w }),
  bikeWheel(k, "Rear wheel", { y: WHEEL.rear, r: WHEEL.r, w: WHEEL.w }),
  k.box("Deck", { at: [0, (DECK.from + DECK.to) / 2, DECK.z], size: [DECK.width, DECK.to - DECK.from, DECK.thickness], mat: color }),
  k.box("Mudguard", { at: [0, WHEEL.rear, FENDER.z], size: [FENDER.width, FENDER.length, 0.01], mat: "steel" }),
  tubePair(k, "Fork", COLUMN.foot, [COLUMN.foot[0] + 0.01, 0.24], { x: 0.045, t: 0.025, mat: "steel" }),
  tube(k, "Neck", [DECK.from, DECK.z + DECK.thickness], [COLUMN.foot[0] + 0.01, 0.24], { t: 0.03, mat: color }),
  tube(k, "Column", [COLUMN.foot[0] + 0.01, 0.2], COLUMN.top, { t: COLUMN.width, mat: color }),
  handlebars(k, [COLUMN.top[0], BARS.z], { type: "flat", barW: BARS.width }),
]);
