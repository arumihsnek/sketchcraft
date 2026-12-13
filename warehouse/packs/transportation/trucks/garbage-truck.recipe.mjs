import { assemble } from "../../../kit/model.mjs";
import { CAB_OVER, CAB_GAP, VEHICLE_COLOURS, RIGID, TRUCK } from "../../../kit/dimensions.mjs";
import { rigid } from "../../../kit/trucks.mjs";

const G = RIGID.garbage;
const HOPPER = { width: 1.6, height: 0.55, z: 1.45 }; // the dark loading mouth in the tail

export const meta = {
  id: "garbage-truck",
  name: "Garbage truck",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "garbage truck", "refuse truck", "rubbish", "waste", "bin lorry", "previs", "site plan"],
  description: "A generic rear-loading garbage truck, 7.7 m long and 3.2 m tall: a cab-over cab, a tall packer body that steps down to a low hopper at the tail with a dark loading mouth, and a tandem rear axle. No logos.",
  params: { color: { default: "carGreen", options: [...VEHICLE_COLOURS] } },
  size: () => [TRUCK.W, G.L, TRUCK.floor + Math.max(...G.outline.map((p) => p[1]))],
};

export const variants = {
  default: { params: {}, requests: ["a garbage truck", "a green rear loader refuse truck", "a bin lorry with a packer body"] },
  white: { params: { color: "carWhite" }, requests: ["a white garbage truck", "a white waste collection truck"] },
  blue: { params: { color: "carBlue" }, requests: ["a blue refuse truck", "a blue garbage truck for a street scene"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => {
  const { parts, bodyY } = rigid(k, { length: G.L, color, rears: G.rears });
  const outline = G.outline.map(([y, z]) => [bodyY + y, TRUCK.floor + z]);
  const tail = outline[outline.length - 1][0];
  return [
    ...parts,
    k.group("Packer body",
      k.prism("Body", { across: "x", c: 0, width: G.bodyW, outline, mat: color }),
      k.box("Hopper mouth", { at: [0, tail + 0.005, HOPPER.z], size: [HOPPER.width, 0.01, HOPPER.height], mat: "black" })),
  ];
});
