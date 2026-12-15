import { assemble } from "../../../kit/model.mjs";
import { quarterCurve } from "../../../kit/trim.mjs";

const FRONT_SHARE = 0.8; // the scroll's underside starts this far up the corbel's end and sweeps back to the wall's foot

export const meta = {
  id: "corbel",
  name: "Corbel",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "corbel", "bracket", "support", "trim", "mantel", "countertop support", "wall unit"],
  description: "A wall bracket that carries a shelf, mantel, countertop or eave: a curved scroll that sweeps down to the wall, or a stepped bracket in three steps. The wall is the plane y = 0 and the corbel projects toward -Y, its top flat at z = its height. 30 cm tall, 15 cm out and 10 cm wide by default.",
  params: {
    height: { default: 0.3, min: 0.15, max: 0.6, unit: "m" },
    projection: { default: 0.15, min: 0.08, max: 0.4, unit: "m" },
    width: { default: 0.1, min: 0.06, max: 0.2, unit: "m" },
    profile: { default: "scroll", options: ["scroll", "stepped"] },
    wood: { default: "oak", options: ["oak", "walnut", "pine", "paintedWhite"] },
  },
  size: (p) => [p.width, p.projection, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a corbel", "a curved wooden wall bracket, 30 cm", "a scroll corbel under a shelf"] },
  stepped: { params: { profile: "stepped", wood: "paintedWhite" }, requests: ["a stepped corbel in white", "a three step wall bracket"] },
  large: { params: { height: 0.5, projection: 0.3, width: 0.16, wood: "walnut" }, requests: ["a large walnut corbel for a mantel, 50 cm", "a big scroll bracket 30 cm out"] },
};

export const build = (input) => assemble(meta, input, (k, { height: h, projection: p, width, profile, wood }) => {
  const scroll = [[0, h], [-p, h], ...quarterCurve(-p, FRONT_SHARE * h, 0, 0)];
  const stepped = [[0, h], [-p, h], [-p, 0.66 * h], [-0.66 * p, 0.66 * h], [-0.66 * p, 0.33 * h], [-0.33 * p, 0.33 * h], [-0.33 * p, 0], [0, 0]];
  return [k.prism("Bracket", { across: "x", width, outline: profile === "scroll" ? scroll : stepped, mat: wood })];
});
