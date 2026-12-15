import { assemble } from "../../../kit/model.mjs";

const BARS = { "#3": 0.0095, "#4": 0.0127, "#5": 0.0159 }; // diameter in metres by US bar number
const CHAIR = { height: 0.05, width: 0.03 };

export const meta = {
  id: "rebar-mat",
  name: "Rebar mat",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "rebar", "reinforcing steel", "slab reinforcement", "rebar mat", "concrete", "site", "foundation"],
  description: "A two-way mat of reinforcing bar for a slab or footing: bars along x and along y at the chosen spacing, tied at the crossings, on plastic bar chairs that hold it 5 cm off the ground. Bar sizes #3, #4 and #5 (9.5, 12.7 and 15.9 mm); 2.4 x 3 m at 30 cm centres in #4 by default.",
  params: {
    width: { default: 2.4, min: 1, max: 4, unit: "m" },
    length: { default: 3, min: 1, max: 4, unit: "m" },
    spacing: { default: 0.3, min: 0.15, max: 0.45, unit: "m" },
    bar: { default: "#4", options: Object.keys(BARS) },
  },
  size: (p) => {
    const d = BARS[p.bar];
    return [p.width, p.length, CHAIR.height + 2 * d];
  },
};

export const variants = {
  default: { params: {}, requests: ["a rebar mat", "a two-way #4 rebar mat at 12 inch centres, 2.4 by 3 m", "slab reinforcing steel on chairs"] },
  heavy: { params: { bar: "#5", spacing: 0.2, width: 1.8, length: 2.4 }, requests: ["a heavy #5 rebar mat at 8 inch centres", "a footing mat of 16 mm bars, tight spacing"] },
  light: { params: { bar: "#3", spacing: 0.4, width: 3.6, length: 3.6 }, requests: ["a light #3 rebar grid at 16 inch centres, 3.6 m square", "a patio slab rebar mat"] },
};

export const build = (input) => assemble(meta, input, (k, { width, length, spacing, bar }) => {
  const d = BARS[bar], r = d / 2, lower = CHAIR.height, upper = CHAIR.height + d;
  const along = (extent, step) => { // bar centres across `extent`, a bar at each end and one every `step`
    const n = Math.floor((extent - d) / step), used = n * step;
    return Array.from({ length: n + 1 }, (_, i) => -used / 2 + i * step);
  };
  const xs = along(width, spacing), ys = along(length, spacing);
  const chairs = xs.filter((_, i) => i % 2 === 0).flatMap((x) => ys.filter((_, j) => j % 2 === 0).map((y) => [x, y]));
  return [
    k.group("Chairs", ...chairs.map(([x, y], i) => k.box(`Chair ${i + 1}`, { at: [x, y, 0], size: [CHAIR.width, CHAIR.width, lower], mat: "black" }))),
    k.group("Bars along x", ...ys.map((y, i) => k.cyl(`Bar ${i + 1}`, { at: [-width / 2, y, lower + r], r, h: width, axis: "x", mat: "castIron" }))),
    k.group("Bars along y", ...xs.map((x, i) => k.cyl(`Bar ${i + 1}`, { at: [x, -length / 2, upper + r], r, h: length, axis: "y", mat: "castIron" }))),
  ];
});
