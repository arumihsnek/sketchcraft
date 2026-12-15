import { assemble } from "../../../kit/model.mjs";
import { CAB_OVER, CAB_GAP, VEHICLE_COLOURS, RIGID, TRUCK } from "../../../kit/dimensions.mjs";
import { rigid } from "../../../kit/trucks.mjs";

const D = RIGID.dump;
const WALL = 0.12;
const HOIST = { r: 0.09, h: 0.9 };

export const meta = {
  id: "dump-truck",
  name: "Dump truck",
  category: "Transportation",
  pack: "Trucks",
  tags: ["truck", "dump truck", "tipper", "construction", "haulage", "lorry", "previs", "site plan"],
  description: "A generic cab-over dump truck, 7.6 m long and 3.0 m tall: a steel dump body 2.4 m wide and 1.35 m deep with a tall headboard over the cab, a hoist ram and a tailgate, on a tandem or single rear axle with dual tyres. No logos.",
  params: { color: { default: "carYellow", options: [...VEHICLE_COLOURS] }, rearAxles: { default: 2, min: 1, max: 2, unit: "axles" } },
  size: () => [TRUCK.W, D.L, CAB_OVER.roof],
};

export const variants = {
  default: { params: {}, requests: ["a dump truck", "a yellow tandem dump truck", "a construction tipper lorry with a dump body"] },
  orange: { params: { color: "carOrange" }, requests: ["an orange dump truck", "an orange construction dump truck"] },
  single: { params: { rearAxles: 1, color: "carWhite" }, requests: ["a single axle dump truck", "a small white dump truck with one rear axle"] },
};

export const build = (input) => assemble(meta, input, (k, { color, rearAxles }) => {
  const { parts, bodyY } = rigid(k, { length: D.L, color, rears: D.rears[rearAxles - 1] });
  const len = D.L - (CAB_OVER.len + CAB_GAP) - D.rearOverhang, mid = bodyY + len / 2, top = D.bodyZ + D.bodyH;
  return [
    ...parts,
    k.group("Dump body",
      k.box("Body", { at: [0, mid, D.bodyZ], size: [D.bodyW, len, D.bodyH], mat: color, top: [{ type: "recess", inset: WALL, depth: D.bodyH - WALL, floor: "steel" }] }),
      k.box("Headboard", { at: [0, bodyY + WALL / 2, D.bodyZ], size: [D.bodyW, WALL, D.headH], mat: color }),
      k.box("Tailgate hinge", { at: [0, bodyY + len - 0.04, top], size: [D.bodyW, 0.08, 0.08], mat: "steel" })),
    k.cyl("Hoist ram", { at: [0, bodyY + 0.5, TRUCK.frameBottom + TRUCK.frameH], r: HOIST.r, h: HOIST.h, mat: "steel" }),
  ];
});
