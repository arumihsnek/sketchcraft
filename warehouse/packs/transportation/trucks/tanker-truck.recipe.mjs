import { assemble } from "../../../kit/model.mjs";
import { CAB_OVER, CAB_GAP, VEHICLE_COLOURS, RIGID, TRUCK } from "../../../kit/dimensions.mjs";
import { mirrored } from "../../../kit/vehicles.mjs";
import { rigid } from "../../../kit/trucks.mjs";

const T = RIGID.tanker;
const lengthOf = (tank) => CAB_OVER.len + CAB_GAP + tank + T.tail;
const SADDLE = { width: 0.9, depth: 0.25 };
const LADDER = { rail: 0.04, width: 0.4, height: 1.8 };

export const meta = {
  id: "tanker-truck",
  name: "Tanker truck",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "tanker", "tank truck", "fuel truck", "water truck", "lorry", "previs", "site plan"],
  description: "A generic rigid tanker: a cab-over cab and a cylindrical tank 2.1 m across and 4.5 to 7.5 m long (6.2 m by default) on saddles, with two hatches on top, a tail ladder and a tandem rear axle. The shell is stainless, white or yellow. No logos.",
  params: { length: { default: T.defaultLength, min: T.minLength, max: T.maxLength, unit: "m" }, color: { default: "carBlue", options: [...VEHICLE_COLOURS] }, shell: { default: "stainless", options: ["stainless", "carWhite", "carYellow"] } },
  size: (p) => [TRUCK.W, lengthOf(p.length), T.z + 2 * T.r + T.domeH],
};

export const variants = {
  default: { params: {}, requests: ["a tanker truck", "a stainless steel fuel tanker with a blue cab", "a rigid tank lorry, 6.2 m tank"] },
  water: { params: { shell: "carWhite", color: "carWhite", length: 4.8 }, requests: ["a white water tanker truck", "a short white tank truck"] },
  long: { params: { shell: "carYellow", color: "carRed", length: 7.5 }, requests: ["a long yellow tanker truck with a red cab", "a big 7.5 m tank truck"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color, shell }) => {
  const total = lengthOf(length), { parts, bodyY } = rigid(k, { length: total, color, rears: T.rear });
  const axisZ = T.z + T.r, tail = bodyY + length;
  return [
    ...parts,
    k.cyl("Tank", { at: [0, bodyY, axisZ], r: T.r, h: length, axis: "y", mat: shell }),
    k.group("Saddles", ...[0.15, 0.85].map((f, i) => k.box(`Saddle ${i + 1}`, { at: [0, bodyY + f * length, TRUCK.frameBottom + TRUCK.frameH], size: [SADDLE.width, SADDLE.depth, T.z - TRUCK.frameBottom - TRUCK.frameH + 0.1], mat: "black" }))),
    k.group("Hatches", ...[0.3, 0.7].map((f, i) => k.cyl(`Hatch ${i + 1}`, { at: [0, bodyY + f * length, T.z + 2 * T.r - 0.05], r: T.domeR, h: T.domeH + 0.05, mat: "steel" }))),
    k.group("Ladder",
      mirrored(k, "Rails", { x: LADDER.width / 2, y: tail + LADDER.rail / 2, z: T.z, size: [LADDER.rail, LADDER.rail, LADDER.height], mat: "steel" }),
      ...[0.2, 0.5, 0.8].map((f, i) => k.box(`Rung ${i + 1}`, { at: [0, tail + LADDER.rail / 2, T.z + f * LADDER.height], size: [LADDER.width, LADDER.rail, LADDER.rail], mat: "steel" }))),
  ];
});
