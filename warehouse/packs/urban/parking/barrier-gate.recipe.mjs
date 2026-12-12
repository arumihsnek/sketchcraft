import { assemble } from "../../../kit/model.mjs";

const CABINET = { width: 0.3, depth: 0.3, height: 1.05 };
const ARM = { height: 0.1, depth: 0.06, z: 0.9, stripe: 0.3 };
const REST = { width: 0.08, height: 0.85, inset: 0.1 };
const LAMP = { radius: 0.04, height: 0.05 };

export const meta = {
  id: "barrier-gate",
  name: "Barrier gate",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "barrier", "boom gate", "boom barrier", "gate arm", "entrance", "car park", "access control"],
  description: "A parking boom barrier: a yellow control cabinet with a warning lamp and a red and white striped boom lying across the lane to an arm rest post. 3 m boom by default, closed, with a 2.4 m and a 4.5 m boom; the boom runs along +X from the cabinet.",
  params: { boom: { default: 3, min: 2, max: 6, unit: "m" } },
  size: (p) => [CABINET.width + p.boom, CABINET.depth, CABINET.height + LAMP.height],
};

export const variants = {
  default: { params: {}, requests: ["a barrier gate", "a 3 m parking boom barrier", "a car park entrance boom gate"] },
  short: { params: { boom: 2.4 }, requests: ["a short 2.4 m boom barrier", "a single lane parking gate arm"] },
  wide: { params: { boom: 4.5 }, requests: ["a 4.5 m boom barrier for a wide entrance", "a long parking lot gate arm"] },
};

export const build = (input) => assemble(meta, input, (k, { boom }) => {
  const start = CABINET.width / 2, count = Math.max(2, Math.round(boom / ARM.stripe)), seg = boom / count;
  return [
    k.box("Cabinet", { at: [0, 0, 0], size: [CABINET.width, CABINET.depth, CABINET.height], mat: "safetyYellow" }),
    k.cyl("Warning lamp", { at: [0, 0, CABINET.height], r: LAMP.radius, h: LAMP.height, mat: "ember" }),
    k.group("Boom", ...Array.from({ length: count }, (_, i) => k.box(`Segment ${i + 1}`, { at: [start + seg * (i + 0.5), 0, ARM.z], size: [seg, ARM.depth, ARM.height], mat: i % 2 ? "signalRed" : "white" }))),
    k.box("Arm rest", { at: [start + boom - REST.inset, 0, 0], size: [REST.width, REST.width, ARM.z], mat: "steel" }),
  ];
});
