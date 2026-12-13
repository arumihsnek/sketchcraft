import { assemble } from "../../../kit/model.mjs";
import { VEHICLE_COLOURS, SEMI } from "../../../kit/dimensions.mjs";
import { tractor } from "../../../kit/trucks.mjs";

const T = SEMI.tractor;
const COLOURS = [...VEHICLE_COLOURS];

export const meta = {
  id: "semi-tractor",
  name: "Semi tractor",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "semi", "tractor", "lorry", "18 wheeler", "highway", "previs", "site plan"],
  description: "A generic highway semi tractor (a tractor unit without its trailer), 8 m long and 2.6 m wide: a long hood, a sleeper or day cab, two fuel tanks, exhaust stacks, a fifth wheel and a tandem drive axle on dual tyres. No logos. A sleeper cab is 3.7 m tall, a day cab 3.3 m.",
  params: { color: { default: "carRed", options: COLOURS }, cab: { default: "sleeper", options: ["sleeper", "day"] } },
  size: (p) => [SEMI.W, T.L, p.cab === "sleeper" ? T.sleeperRoof : T.dayRoof],
};

export const variants = {
  default: { params: {}, requests: ["a semi tractor", "a red semi truck tractor with a sleeper cab", "a highway truck tractor unit, 8 m long"] },
  day: { params: { cab: "day", color: "carBlue" }, requests: ["a blue day cab semi tractor", "a short cab truck tractor without a sleeper"] },
  white: { params: { color: "carWhite" }, requests: ["a white semi tractor", "a white sleeper cab truck tractor"] },
};

export const build = (input) => assemble(meta, input, (k, { color, cab }) => tractor(k, { y: -T.L / 2, color, sleeper: cab === "sleeper" }));
