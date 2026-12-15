import { assemble } from "../../../kit/model.mjs";
import { SEMI } from "../../../kit/dimensions.mjs";
import { trailer } from "../../../kit/trucks.mjs";

export const meta = {
  id: "semi-trailer",
  name: "Semi trailer",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "semi", "trailer", "dry van", "reefer", "freight", "previs", "site plan"],
  description: "A generic highway semi trailer: a 53 ft (16.15 m) or 48 ft (14.63 m) van, 2.6 m wide and 4.1 m tall, on a frame with a kingpin plate, landing gear and a tandem axle on dual tyres. The reefer adds a refrigeration unit on the front wall. No logos.",
  params: { length: { default: "53 ft", options: Object.keys(SEMI.trailerLengths) }, kind: { default: "dry", options: ["dry", "reefer"] } },
  size: (p) => [SEMI.W, SEMI.trailerLengths[p.length] + (p.kind === "reefer" ? SEMI.reeferLen : 0), SEMI.deck + SEMI.boxH],
};

export const variants = {
  default: { params: {}, requests: ["a semi trailer", "a 53 ft dry van trailer", "a white freight trailer for a semi truck"] },
  short: { params: { length: "48 ft" }, requests: ["a 48 ft semi trailer", "a shorter dry van trailer"] },
  reefer: { params: { kind: "reefer" }, requests: ["a refrigerated semi trailer", "a 53 ft reefer trailer with a cooling unit"] },
};

export const build = (input) => assemble(meta, input, (k, { length, kind }) => {
  const total = SEMI.trailerLengths[length] + (kind === "reefer" ? SEMI.reeferLen : 0);
  return trailer(k, { y: -total / 2, length: SEMI.trailerLengths[length], color: "carWhite", reefer: kind === "reefer" });
});
