import { assemble } from "../../../kit/model.mjs";
import { LUMBER, STUD_SPACING } from "../../../kit/dimensions.mjs";
import { FRAMING_MATERIAL } from "../../../kit/framing.mjs";
import { PITCH_PARAM, pitchAngle } from "../../../kit/roofs.mjs";

const [T, WALL_DEPTH] = LUMBER["2x4"];
const JOIST = LUMBER["2x6"][1]; // ceiling joists are 2x6
const RIDGE = LUMBER["2x8"][1];
const RAFTER_DEPTH = { "2x6": LUMBER["2x6"][1], "2x8": LUMBER["2x8"][1], "2x10": LUMBER["2x10"][1] };
const PLATE_TOP = 0.45; // the wall stubs under the plates stand this tall
const PLATES = 2 * T;
const COLLAR_HEIGHT = 0.4; // the collar tie sits at this share of the way up to the ridge

/** the numbers the size and the build share */
function layout({ span, pitch, overhang, rafter, count }) {
  const a = pitchAngle(pitch), tan = Math.tan(a), half = span / 2, depth = RAFTER_DEPTH[rafter] / Math.cos(a), seat = PLATE_TOP + JOIST; // the rafter's underside crosses the plate's outer face here
  const under = (y) => seat + (half - Math.abs(y)) * tan, ridgeY = T / 2;
  return { tan, half, depth, seat, under, ridgeY, length: (count - 1) * STUD_SPACING + T, zTop: under(ridgeY) + depth, reach: half + overhang };
}

export const meta = {
  id: "rafter-frame",
  name: "Rafter frame",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "rafters", "roof framing", "ridge board", "ceiling joists", "collar tie", "carpentry"],
  description: "A stick-framed gable roof: pairs of common rafters at 40.6 cm (16 in) centres with plumb cuts at the ridge board and tails, ceiling joists tying their feet across the top plates of two stud walls, and a collar tie at each pair. The ridge runs along x; the span is the outside width of the walls. 5 m, 6:12, 2x8 rafters and five pairs by default.",
  params: {
    span: { default: 5, min: 3, max: 8, unit: "m" },
    pitch: PITCH_PARAM(6),
    overhang: { default: 0.4, min: 0.1, max: 0.6, unit: "m" },
    rafter: { default: "2x8", options: ["2x6", "2x8", "2x10"] },
    count: { default: 5, min: 2, max: 10, unit: "pairs" },
  },
  size: (p) => {
    const l = layout(p);
    return [l.length, 2 * l.reach, l.zTop];
  },
};

export const variants = {
  default: { params: {}, requests: ["a rafter frame", "a stick-framed gable roof with a ridge board and ceiling joists", "common rafters at 16 inch centres, 5 m span"] },
  steep: { params: { span: 4, pitch: 12, rafter: "2x6", count: 4, overhang: 0.3 }, requests: ["a steep 12:12 rafter frame, 4 m span", "a cabin roof frame with 2x6 rafters"] },
  wide: { params: { span: 7, pitch: 5, rafter: "2x10", count: 7, overhang: 0.5 }, requests: ["a wide 7 m rafter frame with 2x10 rafters", "a low pitched roof frame with ridge board and collar ties"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const L = layout(p), mat = FRAMING_MATERIAL, { half, depth, under, length } = L, xs = Array.from({ length: p.count }, (_, i) => -length / 2 + T / 2 + i * STUD_SPACING);
  const rafterOutline = (s) => [[s * L.reach, under(L.reach) + depth], [s * L.ridgeY, under(L.ridgeY) + depth], [s * L.ridgeY, under(L.ridgeY)], [s * L.reach, under(L.reach)]];
  const collarZ = L.seat + (under(0) - L.seat) * COLLAR_HEIGHT, collarHalf = half - (collarZ - L.seat) / L.tan;
  return [
    k.group("Walls", ...[-1, 1].map((s) => k.group("Wall",
      k.box("Top plates", { at: [0, s * (half - WALL_DEPTH / 2), PLATE_TOP - PLATES], size: [length, WALL_DEPTH, PLATES], mat }),
      ...xs.map((x, i) => k.box(`Stud ${i + 1}`, { at: [x, s * (half - WALL_DEPTH / 2), 0], size: [T, WALL_DEPTH, PLATE_TOP - PLATES], mat }))))),
    k.group("Ceiling joists", ...xs.map((x, i) => k.box(`Joist ${i + 1}`, { at: [x, 0, PLATE_TOP], size: [T, p.span, JOIST], mat }))),
    k.box("Ridge board", { at: [0, 0, under(L.ridgeY) + depth - RIDGE], size: [length, T, RIDGE], mat }),
    k.group("Rafters", ...xs.flatMap((x, i) => [-1, 1].map((s) => k.prism(`Rafter ${i + 1}${s < 0 ? "a" : "b"}`, { across: "x", c: x, width: T, outline: rafterOutline(s), mat })))),
    k.group("Collar ties", ...xs.map((x, i) => k.box(`Collar tie ${i + 1}`, { at: [x, 0, collarZ], size: [T, 2 * collarHalf, T], mat }))),
  ];
});
