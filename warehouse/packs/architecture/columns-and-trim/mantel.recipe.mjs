import { assemble } from "../../../kit/model.mjs";
import { TRIM_WOOD_PARAM } from "../../../kit/trim.mjs";

const LEG = { width: 0.14, depth: 0.16 };
const FRIEZE = 0.16;
const SHELF = { thickness: 0.05, overhang: 0.05, depth: 0.22 };
const PLATE = { thickness: 0.01, inset: 0.025 }; // the raised plates on a panelled mantel's face

export const meta = {
  id: "mantel",
  name: "Fireplace mantel",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "mantel", "fireplace surround", "mantelpiece", "trim", "millwork", "fireplace", "wall unit"],
  description: "A fireplace mantel surround: two legs and a frieze framing the opening, under a shelf that overhangs them, plain or with raised panels on the legs and frieze. The wall is the plane y = 0 and the mantel stands against it, projecting toward -Y. 1.6 m wide and 1.2 m tall by default; the opening is as wide as the legs leave and as tall as the frieze and shelf leave.",
  params: {
    width: { default: 1.6, min: 1.2, max: 2.4, unit: "m" },
    height: { default: 1.2, min: 1, max: 1.5, unit: "m" },
    style: { default: "plain", options: ["plain", "paneled"] },
    wood: TRIM_WOOD_PARAM,
  },
  size: (p) => [p.width, SHELF.depth, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a fireplace mantel", "a plain white mantel surround, 1.6 m", "a mantelpiece with a shelf"] },
  paneled: { params: { style: "paneled", wood: "oak", width: 1.9 }, requests: ["a paneled oak fireplace surround, 1.9 m", "a traditional mantel with raised panels"] },
  tall: { params: { height: 1.45, width: 2.2, wood: "walnut" }, requests: ["a tall walnut mantel for a big hearth", "a wide 2.2 m fireplace surround"] },
};

export const build = (input) => assemble(meta, input, (k, { width, height, style, wood }) => {
  const body = width - 2 * SHELF.overhang, legH = height - FRIEZE - SHELF.thickness, ly = -LEG.depth / 2;
  const inner = body - 2 * LEG.width, frontY = -LEG.depth - PLATE.thickness / 2;
  const plates = style === "paneled" ? [
    ...[-1, 1].map((s) => k.box("Leg panel", { at: [s * (body / 2 - LEG.width / 2), frontY, PLATE.inset], size: [LEG.width - 2 * PLATE.inset, PLATE.thickness, legH - 2 * PLATE.inset], mat: wood })),
    k.box("Frieze panel", { at: [0, frontY, legH + PLATE.inset], size: [inner - 2 * PLATE.inset, PLATE.thickness, FRIEZE - 2 * PLATE.inset], mat: wood }),
  ] : [];
  return [
    ...[-1, 1].map((s) => k.box("Leg", { at: [s * (body / 2 - LEG.width / 2), ly, 0], size: [LEG.width, LEG.depth, legH], mat: wood })),
    k.box("Frieze", { at: [0, ly, legH], size: [body, LEG.depth, FRIEZE], mat: wood }),
    k.box("Shelf", { at: [0, -SHELF.depth / 2, height - SHELF.thickness], size: [width, SHELF.depth, SHELF.thickness], mat: wood }),
    ...plates,
  ];
});
