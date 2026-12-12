import { assemble } from "../../../kit/model.mjs";
import { column, WIDEST_RATIO } from "../../../kit/columns.mjs";

const PROJECTION_RATIO = 0.3; // a pilaster stands out about a third of its width

export const meta = {
  id: "pilaster",
  name: "Pilaster",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "pilaster", "column", "classical", "wall trim", "facade", "wall unit"],
  description: "A flat column built into a wall: the same plinth, base, tapered shaft and capital as the round column, but square in plan and standing out only a third of its width. The wall is the plane y = 0 and the pilaster projects toward -Y. 2.7 m tall and 30 cm wide by default.",
  params: {
    height: { default: 2.7, min: 1.5, max: 6, unit: "m" },
    width: { default: 0.3, min: 0.15, max: 0.6, unit: "m" },
    finish: { default: "paintedWhite", options: ["paintedWhite", "stone"] },
  },
  size: (p) => [p.width * WIDEST_RATIO, p.width * WIDEST_RATIO * PROJECTION_RATIO, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a pilaster", "a classical wall pilaster, 2.7 m", "a flat white column against a wall"] },
  stone: { params: { height: 3.6, width: 0.45, finish: "stone" }, requests: ["a tall stone pilaster for a facade, 3.6 m", "a stone wall column 45 cm wide"] },
  narrow: { params: { height: 2.4, width: 0.18 }, requests: ["a narrow pilaster, 18 cm wide", "a slim white wall pilaster for a hall"] },
};

export const build = (input) => assemble(meta, input, (k, { height, width, finish }) => {
  const depth = width * PROJECTION_RATIO, reach = (width * WIDEST_RATIO * PROJECTION_RATIO) / 2;
  return column(k, { shape: "square", at: [0, -reach], d: width, depth, height, mat: finish });
});
