import { assemble } from "../../../kit/model.mjs";
import { column, WIDEST_RATIO } from "../../../kit/columns.mjs";

export const meta = {
  id: "round-column",
  name: "Round column",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "column", "pillar", "classical", "porch", "tuscan", "portico"],
  description: "A classical round column in the Tuscan proportions: a square plinth and a rounded base, a shaft that narrows by a sixth toward the top, and a capital of neck, flared echinus and square abacus. 2.7 m tall and 30 cm across the shaft's foot by default; choose the height, the diameter and painted white or stone.",
  params: {
    height: { default: 2.7, min: 1.5, max: 6, unit: "m" },
    diameter: { default: 0.3, min: 0.15, max: 0.6, unit: "m" },
    finish: { default: "paintedWhite", options: ["paintedWhite", "stone"] },
  },
  size: (p) => [p.diameter * WIDEST_RATIO, p.diameter * WIDEST_RATIO, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a round column", "a classical porch column, 2.7 m tall", "a white Tuscan column"] },
  stone: { params: { height: 4.2, diameter: 0.5, finish: "stone" }, requests: ["a tall stone column for a portico, 4.2 m", "a big round stone pillar"] },
  slender: { params: { height: 2.4, diameter: 0.2 }, requests: ["a slender porch column, 2.4 m", "a thin white round column, 20 cm"] },
};

export const build = (input) => assemble(meta, input, (k, { height, diameter, finish }) => column(k, { at: [0, 0], d: diameter, height, mat: finish }));
