import { assemble } from "../../../kit/model.mjs";
import { CAB_OVER, VEHICLE_COLOURS, RIGID, TRUCK } from "../../../kit/dimensions.mjs";
import { rigid } from "../../../kit/trucks.mjs";

const M = RIGID.mixer;
const PEDESTAL = { size: 0.3, rear: 0.55 };

// the tilted drum's silhouette: its end rectangle rotated about the pivot
const rad = M.tilt * Math.PI / 180, ROT = [Math.cos(rad), Math.sin(rad)];
const rotateYZ = ([y, z], [py, pz]) => [py + (y - py) * ROT[0] - (z - pz) * ROT[1], pz + (y - py) * ROT[1] + (z - pz) * ROT[0]];
const SIZE = (() => {
  const y0 = -M.L / 2 + CAB_OVER.len + 0.1, pivot = [y0 + M.neckLen + M.drumLen / 2, M.drumZ];
  const pts = [[y0, M.drumZ - M.neckR], [y0, M.drumZ + M.neckR], [y0 + M.neckLen + M.drumLen, M.drumZ - M.drumR], [y0 + M.neckLen + M.drumLen, M.drumZ + M.drumR]].map((p) => rotateYZ(p, pivot));
  return { height: Math.max(CAB_OVER.roof, ...pts.map((p) => p[1])) };
})();

export const meta = {
  id: "cement-mixer",
  name: "Cement mixer truck",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "cement mixer", "concrete mixer", "ready mix", "construction", "lorry", "previs", "site plan"],
  description: "A generic ready-mix concrete truck, 7.8 m long: a cab-over cab and a big tilted drum (2.1 m across, rising toward the tail) on two pedestals, with a discharge chute at the back and a tandem rear axle. No logos.",
  params: { color: { default: "carOrange", options: [...VEHICLE_COLOURS] } },
  size: () => [TRUCK.W, M.L, SIZE.height],
};
export const variants = {
  default: { params: {}, requests: ["a cement mixer truck", "an orange concrete mixer truck with a tilted drum", "a ready mix concrete lorry"] },
  white: { params: { color: "carWhite" }, requests: ["a white cement mixer", "a white concrete truck"] },
  yellow: { params: { color: "carYellow" }, requests: ["a yellow concrete mixer truck", "a yellow cement truck for a job site"] },
};

export const build = (input) => assemble(meta, input, (k, { color }) => {
  const { parts, bodyY } = rigid(k, { length: M.L, color, rears: M.rears });
  const neckEnd = bodyY + M.neckLen, pivot = [0, neckEnd + M.drumLen / 2, M.drumZ];
  const tail = M.L / 2;
  return [
    ...parts,
    k.group("Pedestals",
      k.box("Front", { at: [0, bodyY + 0.6, TRUCK.frameBottom + TRUCK.frameH], size: [1.0, PEDESTAL.size, M.drumZ - M.drumR + 0.4 - TRUCK.frameBottom - TRUCK.frameH], mat: "steel" }),
      k.box("Rear", { at: [0, tail - 1.2, TRUCK.frameBottom + TRUCK.frameH], size: [1.0, PEDESTAL.size, PEDESTAL.rear + 0.5], mat: "steel" })),
    k.turned("Drum", { center: pivot, axis: [1, 0, 0], angle: M.tilt },
      k.cyl("Neck", { at: [0, bodyY, M.drumZ], r: M.neckR, h: M.neckLen, axis: "y", mat: color }),
      k.cyl("Barrel", { at: [0, neckEnd, M.drumZ], r: M.drumR, h: M.drumLen, axis: "y", mat: color })),
    k.box("Chute", { at: [0, tail - 0.15, 1.1], size: [0.4, 0.3, 0.15], mat: "steel" }),
  ];
});
