import { assemble } from "../../../kit/model.mjs";
import { LUMBER } from "../../../kit/dimensions.mjs";

const BUNK = LUMBER["4x4"][0]; // the 4x4 bearers the bundle rests on
const STRAP = { thickness: 0.003, width: 0.025 };
const BUNK_INSET = 0.4; // the outer bunks stand this far from each end

export const meta = {
  id: "lumber-stack",
  name: "Lumber bundle",
  category: "Construction",
  pack: "Site",
  tags: ["construction", "lumber", "lumber stack", "dimensional lumber", "framing lumber", "building materials", "site", "delivery"],
  description: "A delivered bundle of dimensional lumber: boards laid flat in layers on three 4x4 bunks and held with two steel straps. 2x4, 2x6, 2x10 or 4x4 stock in 2.44, 3.66 or 4.88 m (8, 12 or 16 ft) lengths, running along y, with the bunks on z = 0 under it.",
  params: {
    stock: { default: "2x4", options: ["2x4", "2x6", "2x10", "4x4"] },
    length: { default: 2.44, options: [2.44, 3.66, 4.88] },
    columns: { default: 8, min: 3, max: 12, unit: "boards" },
    layers: { default: 10, min: 2, max: 14, unit: "layers" },
  },
  size: (p) => [p.columns * LUMBER[p.stock][1] + 2 * STRAP.thickness, p.length, BUNK + p.layers * LUMBER[p.stock][0] + STRAP.thickness],
};

export const variants = {
  default: { params: {}, requests: ["a lumber bundle", "a bundle of 2x4 studs, 8 ft", "a stack of framing lumber on bunks"] },
  joists: { params: { stock: "2x10", length: 4.88, columns: 5, layers: 6 }, requests: ["a bundle of 16 ft 2x10 joists", "a lumber stack of floor joist stock"] },
  posts: { params: { stock: "4x4", length: 3.66, columns: 5, layers: 5 }, requests: ["a stack of 12 ft 4x4 posts", "a bundle of 4x4 timbers on bunks"] },
};

export const build = (input) => assemble(meta, input, (k, { stock, length, columns, layers }) => {
  const [t, w] = LUMBER[stock], width = columns * w, top = BUNK + layers * t, x0 = -width / 2 + w / 2;
  const strapY = [-1, 1].map((s) => s * (length / 2 - BUNK_INSET - 0.2));
  const strap = (y, i) => k.group(`Strap ${i + 1}`,
    ...[-1, 1].map((s) => k.box("Side", { at: [s * (width / 2 + STRAP.thickness / 2), y, BUNK - STRAP.thickness], size: [STRAP.thickness, STRAP.width, layers * t + 2 * STRAP.thickness], mat: "steel" })),
    k.box("Top", { at: [0, y, top], size: [width + 2 * STRAP.thickness, STRAP.width, STRAP.thickness], mat: "steel" }),
    k.box("Bottom", { at: [0, y, BUNK - STRAP.thickness], size: [width, STRAP.width, STRAP.thickness], mat: "steel" }));
  return [
    k.group("Bunks", ...[-1, 0, 1].map((s) => k.box("Bunk", { at: [0, s * (length / 2 - BUNK_INSET), 0], size: [width, BUNK, BUNK], mat: "pine" }))),
    k.group("Boards", ...Array.from({ length: layers }, (_, layer) => k.slats(`Layer ${layer + 1}`, { at: [x0, 0, BUNK + layer * t], size: [w, length, t], count: columns, pitch: [w, 0, 0], mat: "pine" }))),
    k.group("Straps", ...strapY.map(strap)),
  ];
});
