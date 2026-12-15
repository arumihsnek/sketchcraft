import { assemble } from "../../../kit/model.mjs";
import { CASTER, casters } from "../../../kit/fixtures.mjs";

const LID_SHARE = 0.3; // the lid's share of the case's height
const SEAM = { overhang: 0.004, height: 0.014 }; // the steel lip where lid meets body stands this far proud
const CORNER = 0.04;
const LATCH = { size: [0.06, 0.015, 0.05], inset: 0.2, below: 0.025 };
const HANDLE = { size: [0.015, 0.12, 0.05] };
const CASTER_INSET = 0.08;

export const meta = {
  id: "road-case",
  name: "Road case",
  category: "Entertainment",
  pack: "Previs props",
  tags: ["film", "road case", "flight case", "equipment", "touring", "previs", "set", "crate"],
  description: "A heavy-duty road (flight) case: a black laminate body and lid, steel corner posts, a steel lip round the seam, two butterfly latches on the front and a recessed handle on each end. 90 x 55 cm and 55 cm tall by default; the wheeled version stands on four swivel casters.",
  params: {
    width: { default: 0.9, min: 0.4, max: 1.4, unit: "m" },
    depth: { default: 0.55, min: 0.3, max: 0.8, unit: "m" },
    height: { default: 0.55, min: 0.3, max: 0.9, unit: "m" },
    wheels: { default: "none", options: ["none", "wheeled"] },
  },
  size: (p) => [p.width + 2 * SEAM.overhang, p.depth + 2 * SEAM.overhang + LATCH.size[1], p.height + (p.wheels === "wheeled" ? CASTER.height : 0)],
};

export const variants = {
  default: { params: {}, requests: ["a road case", "a flight case for equipment, 90 x 55 cm", "a black touring road case with latches"] },
  small: { params: { width: 0.6, depth: 0.4, height: 0.4 }, requests: ["a small road case", "a 60 cm flight case for a camera kit"] },
  wheeled: { params: { width: 1.1, depth: 0.6, height: 0.65, wheels: "wheeled" }, requests: ["a wheeled road case", "a big flight case on casters", "a 1.1 m trunk road case with wheels"] },
};

export const build = (input) => assemble(meta, input, (k, { width: w, depth: d, height: h, wheels }) => {
  const base = wheels === "wheeled" ? CASTER.height : 0, lidH = h * LID_SHARE, bodyH = h - lidH, seamZ = base + bodyH - SEAM.height / 2;
  const corners = [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [sx, sy]));
  return [
    ...(wheels === "wheeled" ? [casters(k, { positions: corners.map(([sx, sy]) => [sx * (w / 2 - CASTER_INSET), sy * (d / 2 - CASTER_INSET)]) })] : []),
    k.box("Body", { at: [0, 0, base], size: [w, d, bodyH], mat: "black" }),
    k.box("Lid", { at: [0, 0, base + bodyH], size: [w, d, lidH], mat: "black" }),
    k.box("Seam lip", { at: [0, 0, seamZ], size: [w + 2 * SEAM.overhang, d + 2 * SEAM.overhang, SEAM.height], mat: "steel" }),
    k.group("Corner posts", ...corners.map(([sx, sy]) => k.box("Post", { at: [sx * (w / 2 - CORNER / 2), sy * (d / 2 - CORNER / 2), base], size: [CORNER + SEAM.overhang, CORNER + SEAM.overhang, h], mat: "steel" }))),
    k.group("Latches", ...[-1, 1].map((s) => k.box("Latch", { at: [s * LATCH.inset * w, -d / 2 - SEAM.overhang - LATCH.size[1] / 2, seamZ - LATCH.below], size: LATCH.size, mat: "chrome" }))),
    k.group("Handles", ...[-1, 1].map((s) => k.box("Handle", { at: [s * (w / 2 + SEAM.overhang - HANDLE.size[0] / 2), 0, base + bodyH * 0.45], size: HANDLE.size, mat: "chrome" }))),
  ];
});
