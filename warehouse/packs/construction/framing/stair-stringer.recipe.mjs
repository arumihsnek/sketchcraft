import { assemble } from "../../../kit/model.mjs";
import { LUMBER, STAIR } from "../../../kit/dimensions.mjs";
import { FRAMING_MATERIAL } from "../../../kit/framing.mjs";

const [T, BOARD] = LUMBER["2x12"]; // stringers are cut from 2x12
const HANG = 0.089; // the stringer continues this far past the top riser to meet the header
const SPACING = 0.4; // stringers are at most 16 in apart under 1 1/4 in treads

/** the numbers the size and the build share */
function layout({ steps, rise, run, count }) {
  const slope = rise / run, cos = run / Math.hypot(rise, run), throat = BOARD - rise * cos; // the board left under a notch's root
  const foot = throat / cos / slope; // where the stringer's lower edge meets the floor
  const top = (steps - 1) * run + HANG, bottom = (y) => y * slope - throat / cos;
  return { slope, throat, foot, top, bottom, length: top - foot, width: (count - 1) * SPACING + T, height: steps * rise };
}

export const meta = {
  id: "stair-stringer",
  name: "Stair stringer",
  category: "Construction",
  pack: "Framing",
  tags: ["construction", "framing", "stair stringer", "stairs", "carriage", "rise and run", "carpentry", "deck stairs"],
  description: "Cut stair stringers from 2x12 stock: each notched with the rise and run you choose and left with at least 8.5 cm of wood under every notch, three of them at 40 cm centres with the header board across their tops. The stair climbs toward +Y from the floor at z = 0. Seven 18 x 28 cm steps by default.",
  params: {
    steps: { default: 7, min: 3, max: 14, unit: "risers" },
    rise: { default: STAIR.rise, min: 0.12, max: 0.2, unit: "m" },
    run: { default: STAIR.run, min: 0.24, max: 0.34, unit: "m" },
    count: { default: 3, min: 2, max: 5, unit: "stringers" },
  },
  size: (p) => {
    const l = layout(p);
    return [l.width, l.length + T, l.height];
  },
};

export const variants = {
  default: { params: {}, requests: ["a stair stringer", "three 2x12 stair stringers with 7 risers", "cut stringers for a deck stair, 18 cm rise"] },
  long: { params: { steps: 12, rise: 0.175, run: 0.29, count: 4 }, requests: ["long stair stringers for 12 risers", "four stringers for a basement stair"] },
  steep: { params: { steps: 5, rise: 0.2, run: 0.25, count: 2 }, requests: ["a steep two-stringer stair frame, 5 risers", "short steep stringers, 20 cm rise and 25 cm run"] },
};

export const build = (input) => assemble(meta, input, (k, p) => {
  const L = layout(p), { steps, rise, run, count } = p, mat = FRAMING_MATERIAL, xs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * SPACING);
  const sawtooth = [];
  for (let n = 1; n < steps; n++) sawtooth.push([n * run, n * rise], [n * run, (n + 1) * rise]); // the riser at y = n * run, then the tread
  const outline = [[L.foot, 0], [L.foot, rise], ...sawtooth, [L.top, steps * rise], [L.top, L.bottom(L.top)]];
  return [
    k.group("Stringers", ...xs.map((x, i) => k.prism(`Stringer ${i + 1}`, { across: "x", c: x, width: T, outline, mat }))),
    k.box("Header board", { at: [0, L.top + T / 2, steps * rise - BOARD], size: [L.width, T, BOARD], mat }),
  ];
});
