import { assemble } from "../../../kit/model.mjs";
import { VEHICLE_COLOURS, SEMI } from "../../../kit/dimensions.mjs";
import { tractor, trailer } from "../../../kit/trucks.mjs";

const T = SEMI.tractor;
const trailerY = T.fifth - SEMI.kingpin; // the trailer's front, from the tractor's front: its kingpin sits over the fifth wheel
const totalOf = (p) => trailerY + SEMI.trailerLengths[p.length];

export const meta = {
  id: "tractor-trailer",
  name: "Tractor-trailer",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "semi", "tractor trailer", "18 wheeler", "articulated lorry", "freight", "previs", "site plan"],
  description: "A whole generic highway semi truck: a sleeper-cab tractor coupled to a 53 ft or 48 ft dry van trailer, 2.6 m wide and 4.1 m tall, about 21 m long. Straight, kingpin over the fifth wheel. No logos.",
  params: { color: { default: "carRed", options: [...VEHICLE_COLOURS] }, length: { default: "53 ft", options: Object.keys(SEMI.trailerLengths) } },
  size: (p) => [SEMI.W, totalOf(p), SEMI.deck + SEMI.boxH],
};

export const variants = {
  default: { params: {}, requests: ["a semi truck with a trailer", "a red tractor-trailer, 53 ft", "an 18 wheeler with a dry van trailer"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue tractor trailer", "a blue semi truck pulling a white trailer"] },
  short: { params: { length: "48 ft", color: "carGreen" }, requests: ["a green semi truck with a 48 ft trailer", "a shorter articulated lorry"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const y0 = -totalOf(p) / 2;
  return [tractor(k, { y: y0, color: p.color }), trailer(k, { y: y0 + trailerY, length: SEMI.trailerLengths[p.length], color: "carWhite" })];
});
