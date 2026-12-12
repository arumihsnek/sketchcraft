import { assemble } from "../../../kit/model.mjs";

// Everything below is for the garden wheelbarrow at scale 1 and is multiplied by the model's scale. Y runs from the wheel (-) to the grips (+).
const WHEEL = { y: -0.62, radius: 0.19, thickness: 0.06, hubRadius: 0.05, hubLength: 0.05 };
const HANDLE = { x: 0.24, thickness: 0.035, gripLength: 0.2, gripRadius: 0.02, endY: 0.95, endZ: 0.62 };
const TUB = { lower: { size: [0.48, 0.7, 0.14], y: -0.1 }, upper: { size: [0.66, 0.9, 0.16], y: -0.1 }, floor: 0.36, recessInset: 0.035 };
const LEG = { y: 0.6, size: 0.04, height: 0.5, foot: [0.05, 0.12, 0.02], braceZ: 0.15, brace: 0.03 };
const TUB_COLOURS = ["signalRed", "safetyYellow", "parkGreen", "steel"];
const EXTENT = [TUB.upper.size[0], HANDLE.endY + HANDLE.gripLength - (WHEEL.y - WHEEL.radius), TUB.floor + TUB.lower.size[2] + TUB.upper.size[2]]; // width, length, height at scale 1

export const meta = {
  id: "wheelbarrow",
  name: "Wheelbarrow",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "wheelbarrow", "barrow", "tool", "garden cart", "wheel", "landscaping", "construction"],
  description: "A single-wheel garden wheelbarrow: a flared tub on two timber handles with rubber grips, a tyre and hub at the front and two legs at the back, front toward -Y. 66 cm wide and 2 m long by default; a bigger contractor barrow and a child's size are the other variants. Pick the tub colour.",
  params: {
    scale: { default: 1, min: 0.4, max: 1.5, unit: "x" },
    tub: { default: "signalRed", options: TUB_COLOURS },
  },
  size: (p) => EXTENT.map((v) => v * p.scale),
};

export const variants = {
  default: { params: {}, requests: ["a wheelbarrow", "a red garden wheelbarrow", "a single wheel barrow with timber handles"] },
  contractor: { params: { scale: 1.2, tub: "steel" }, requests: ["a big steel contractor wheelbarrow", "a large builder's wheelbarrow"] },
  kids: { params: { scale: 0.55, tub: "parkGreen" }, requests: ["a small child's wheelbarrow in green", "a mini garden barrow for kids"] },
};

export const build = (input) => assemble(meta, input, (k, { scale: s, tub }) => {
  const sz = (v) => v.map((n) => n * s);
  const hx = HANDLE.x * s, legTop = LEG.height * s;
  const handle = (side) => k.beam("Handle", { across: "x", c: side * hx, width: HANDLE.thickness * s, from: [WHEEL.y * s, WHEEL.radius * s], to: [HANDLE.endY * s, HANDLE.endZ * s], t: HANDLE.thickness * s, mat: "pine" });
  return [
    k.group("Wheel",
      k.cyl("Tyre", { at: [-WHEEL.thickness * s / 2, WHEEL.y * s, WHEEL.radius * s], r: WHEEL.radius * s, h: WHEEL.thickness * s, axis: "x", mat: "black" }),
      k.cyl("Hub", { at: [-WHEEL.hubLength * s / 2, WHEEL.y * s, WHEEL.radius * s], r: WHEEL.hubRadius * s, h: WHEEL.hubLength * s, axis: "x", mat: "steel" })),
    k.group("Handles", handle(-1), handle(1),
      ...[-1, 1].map((side) => k.cyl("Grip", { at: [side * hx, HANDLE.endY * s, HANDLE.endZ * s], r: HANDLE.gripRadius * s, h: HANDLE.gripLength * s, axis: "y", mat: "black" }))),
    k.group("Legs",
      ...[-1, 1].map((side) => k.group("Leg",
        k.box("Post", { at: [side * hx, LEG.y * s, 0], size: [LEG.size * s, LEG.size * s, legTop], mat: "pine" }),
        k.box("Foot", { at: [side * hx, LEG.y * s, 0], size: sz(LEG.foot), mat: "castIron" }))),
      k.box("Brace", { at: [0, LEG.y * s, LEG.braceZ * s], size: [(2 * HANDLE.x) * s, LEG.brace * s, LEG.brace * s], mat: "pine" })),
    k.group("Tub",
      k.box("Lower", { at: [0, TUB.lower.y * s, TUB.floor * s], size: sz(TUB.lower.size), mat: tub }),
      k.box("Upper", { at: [0, TUB.upper.y * s, (TUB.floor + TUB.lower.size[2]) * s], size: sz(TUB.upper.size), mat: tub, top: [{ type: "recess", inset: TUB.recessInset * s, depth: (TUB.upper.size[2] - 0.02) * s, floor: "steel" }] })),
  ];
});
