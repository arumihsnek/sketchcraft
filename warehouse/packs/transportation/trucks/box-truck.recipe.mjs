import { assemble } from "../../../kit/model.mjs";
import { CAB_OVER, CAB_GAP, VEHICLE_COLOURS, RIGID, TRUCK } from "../../../kit/dimensions.mjs";
import { rigid } from "../../../kit/trucks.mjs";

const B = RIGID.boxTruck;
const lengthOf = (box) => CAB_OVER.len + CAB_GAP + box + B.rearOverhang;
const HEIGHT = TRUCK.floor + B.boxH;

export const meta = {
  id: "box-truck",
  name: "Box truck",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "box truck", "delivery", "moving truck", "straight truck", "lorry", "previs", "site plan"],
  description: "A generic cab-over box truck: a cab, a frame, a tall cargo box (2.45 m wide, 2.4 m high) and dual rear tyres, with a rear roll-up door. The box runs 4.9 to 8 m long: 6.1 m (20 ft) by default. No logos.",
  params: { length: { default: B.defaultLength, min: B.minLength, max: B.maxLength, unit: "m" }, color: { default: "carWhite", options: [...VEHICLE_COLOURS] } },
  size: (p) => [B.W, lengthOf(p.length), HEIGHT],
};

export const variants = {
  default: { params: {}, requests: ["a box truck", "a 20 ft white box truck", "a straight delivery truck with a cargo box"] },
  short: { params: { length: 4.9, color: "carBlue" }, requests: ["a 16 ft blue box truck", "a small delivery box truck"] },
  long: { params: { length: 8, color: "carYellow" }, requests: ["a 26 ft yellow moving truck", "a long box truck, 8 m of cargo box"] },
};

export const build = (input) => assemble(meta, input, (k, { length, color }) => {
  const total = lengthOf(length), { parts, bodyY } = rigid(k, { length: total, color, rears: B.rears });
  return [
    ...parts,
    k.group("Cargo box",
      k.box("Box", { at: [0, bodyY + length / 2, TRUCK.floor], size: [B.boxW, length, B.boxH], mat: color }),
      k.box("Roll door", { at: [0, bodyY + length + 0.005, TRUCK.floor + 0.2], size: [B.boxW - 0.5, 0.01, B.boxH - 0.4], mat: "steel" })),
  ];
});
