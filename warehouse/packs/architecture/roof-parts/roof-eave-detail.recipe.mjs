import { assemble } from "../../../kit/model.mjs";
import { LUMBER, STUD_SPACING } from "../../../kit/dimensions.mjs";
import { ROOF_MATERIAL_PARAM, PITCH_PARAM, pitchAngle } from "../../../kit/roofs.mjs";

const [JOIST, STUD_DEPTH] = LUMBER["2x4"]; // studs and plates are 2x4: thickness then width
const PLATE_STACK = 2 * JOIST; // a doubled top plate
const SHEATHING = 0.012;
const WALL_BELOW = 0.35; // wall shown under the soffit
const SOFFIT = 0.012;
const FASCIA = { thickness: 0.019, board: 0.19 };
const DECK = 0.012; // roof sheathing
const SKIN = 0.01; // the roof covering shown in section
const RAFTER_RUN_INSIDE = 0.45; // how far the rafters, deck and covering continue past the wall
const RAFTER_DEPTH = { "2x6": LUMBER["2x6"][1], "2x8": LUMBER["2x8"][1], "2x10": LUMBER["2x10"][1] };

/** the numbers the size and the build share */
function layout({ pitch, overhang, rafter, bays }) {
  const a = pitchAngle(pitch), tan = Math.tan(a), cos = Math.cos(a), yHeel = -SHEATHING, yPlateIn = yHeel + STUD_DEPTH, yTail = -overhang, yIn = yPlateIn + RAFTER_RUN_INSIDE;
  const wallTop = WALL_BELOW + SOFFIT + (yPlateIn - yTail) * tan; // the plate top, where the rafter's seat rests
  const under = (y) => wallTop + (y - yPlateIn) * tan, depth = RAFTER_DEPTH[rafter] / cos; // the rafter's lower edge, and its depth measured up
  return { tan, cos, yHeel, yPlateIn, yTail, yIn, wallTop, under, depth, length: bays * STUD_SPACING + JOIST, zTop: under(yIn) + depth + (DECK + SKIN) / cos };
}

export const meta = {
  id: "roof-eave-detail",
  name: "Roof eave detail",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "eave", "rafter", "birdsmouth", "soffit", "fascia", "roof framing", "roofing", "carpentry"],
  description: "A section through a roof's eave built from real members: 2x4 studs under a doubled top plate, rafters at 40.6 cm (16 in) with a birdsmouth seat on the plate and a plumb-cut tail, fascia on the tails, a soffit under them, roof sheathing and the covering. The wall's outer face is the plane y = 0 and the eave overhangs toward -Y. 6:12 with 2x8 rafters and a 45 cm overhang by default; choose the bays, pitch, rafter size and covering.",
  params: {
    bays: { default: 2, min: 1, max: 6, unit: "bays" },
    pitch: PITCH_PARAM(6),
    overhang: { default: 0.45, min: 0.2, max: 0.9, unit: "m" },
    rafter: { default: "2x8", options: ["2x6", "2x8", "2x10"] },
    covering: ROOF_MATERIAL_PARAM,
  },
  size: (p) => {
    const l = layout(p);
    return [l.length, l.yIn - l.yTail + FASCIA.thickness, l.zTop];
  },
};

export const variants = {
  default: { params: {}, requests: ["a roof eave detail", "a rafter and soffit eave section, 6:12", "a framed roof eave with a birdsmouth"] },
  steep: { params: { pitch: 10, rafter: "2x10", overhang: 0.6, covering: "steel" }, requests: ["a steep 10:12 eave detail with 2x10 rafters", "an eave section with a metal roof and a deep overhang"] },
  shallow: { params: { pitch: 4, rafter: "2x6", overhang: 0.3, bays: 3, covering: "terracotta" }, requests: ["a shallow 4:12 eave section in tile, 2x6 rafters", "a low-pitch eave detail, three bays"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const L = layout(p), { under, depth, wallTop, yHeel, yPlateIn, yTail, yIn, length } = L, x0 = -length / 2 + JOIST / 2;
  const at = (i) => x0 + i * STUD_SPACING, rafter = [
    [yTail, under(yTail) + depth], [yIn, under(yIn) + depth], [yIn, under(yIn)], [yPlateIn, wallTop], [yHeel, wallTop], [yHeel, under(yHeel)], [yTail, under(yTail)],
  ];
  const skin = (y0, y1, z0, thick) => [[y0, z0(y0) + thick], [y1, z0(y1) + thick], [y1, z0(y1)], [y0, z0(y0)]];
  const top = (y) => under(y) + depth, deck = (y) => top(y) + DECK / L.cos;
  const stack = Array.from({ length: p.bays + 1 }, (_, i) => i);
  return [
    k.box("Wall sheathing", { at: [0, yHeel / 2, 0], size: [length, SHEATHING, wallTop - PLATE_STACK], mat: "birchPly" }),
    k.group("Studs", ...stack.map((i) => k.box(`Stud ${i + 1}`, { at: [at(i), STUD_DEPTH / 2, 0], size: [JOIST, STUD_DEPTH, wallTop - PLATE_STACK], mat: "pine" }))),
    k.box("Top plates", { at: [0, STUD_DEPTH / 2, wallTop - PLATE_STACK], size: [length, STUD_DEPTH, PLATE_STACK], mat: "pine" }),
    k.group("Rafters", ...stack.map((i) => k.prism(`Rafter ${i + 1}`, { across: "x", c: at(i), width: JOIST, outline: rafter, mat: "pine" }))),
    k.box("Soffit", { at: [0, (yTail + yHeel) / 2, WALL_BELOW], size: [length, yHeel - yTail, SOFFIT], mat: "paintedWhite" }),
    k.box("Fascia", { at: [0, yTail - FASCIA.thickness / 2, WALL_BELOW], size: [length, FASCIA.thickness, Math.min(FASCIA.board, top(yTail) + DECK / L.cos - WALL_BELOW)], mat: "paintedWhite" }),
    k.prism("Roof deck", { across: "x", width: length, outline: skin(yTail, yIn, top, DECK / L.cos), mat: "birchPly" }),
    k.prism("Roof covering", { across: "x", width: length, outline: skin(yTail, yIn, deck, SKIN / L.cos), mat: p.covering }),
  ];
});
