import { assemble } from "../../../kit/model.mjs";
import { DOOR_HEIGHT, DOOR_WIDTH } from "../../../kit/dimensions.mjs";
import { TRIM_THICKNESS, TRIM_WOOD_PARAM } from "../../../kit/trim.mjs";

const BLOCK_EXTRA = 0.02; // a head or a block stands this far past the legs' outer edges
const BLOCK_THICKNESS = TRIM_THICKNESS + 0.006;
const PLINTH_HEIGHT = 0.18;
const CAP = { height: 0.025, overhang: 0.015 };

export const meta = {
  id: "door-casing",
  name: "Door casing",
  category: "Architecture",
  pack: "Columns and trim",
  tags: ["architecture", "door casing", "trim", "door trim", "architrave", "millwork", "plinth block", "wall unit"],
  description: "The trim around a doorway: two legs and a head over an empty opening, plain and butted, headed (a wider head with a cap moulding) or with plinth blocks at the floor and square rosette blocks at the head. The wall is the plane y = 0 and the casing projects toward -Y; the opening is 81 x 203 cm by default with 9 cm casing.",
  params: {
    openingWidth: { default: DOOR_WIDTH.standard, min: 0.6, max: 1.2, unit: "m" },
    openingHeight: { default: DOOR_HEIGHT, min: 1.9, max: 2.5, unit: "m" },
    casing: { default: 0.089, min: 0.06, max: 0.14, unit: "m" },
    style: { default: "plain", options: ["plain", "headed", "plinth"] },
    wood: TRIM_WOOD_PARAM,
  },
  size: (p) => [
    p.openingWidth + 2 * p.casing + (p.style === "plain" ? 0 : 2 * BLOCK_EXTRA) + (p.style === "headed" ? 2 * CAP.overhang : 0),
    p.style === "plinth" ? BLOCK_THICKNESS : TRIM_THICKNESS + (p.style === "headed" ? CAP.overhang : 0),
    p.openingHeight + p.casing + (p.style === "headed" ? CAP.height : 0),
  ],
};

export const variants = {
  default: { params: {}, requests: ["a door casing", "plain trim around a doorway, 81 x 203 cm", "a butted white door trim set"] },
  headed: { params: { style: "headed", casing: 0.1 }, requests: ["a headed door casing with a cap moulding", "a traditional door trim with a wide head"] },
  plinth: { params: { style: "plinth", wood: "oak", openingWidth: 0.91 }, requests: ["an oak door casing with plinth blocks and rosettes", "a craftsman doorway trim with corner blocks"] },
};

export const build = (input) => assemble(meta, input, (k, { openingWidth: ow, openingHeight: oh, casing: c, style, wood }) => {
  const t = TRIM_THICKNESS, block = style === "plinth", E = BLOCK_EXTRA, side = ow / 2 + c / 2;
  const legBase = block ? PLINTH_HEIGHT : 0, headW = ow + 2 * c + (style === "plain" ? 0 : 2 * E);
  const parts = [
    ...[-1, 1].map((s) => k.box("Leg", { at: [s * side, -t / 2, legBase], size: [c, t, oh - legBase], mat: wood })),
    k.box("Head", { at: [0, -t / 2, oh], size: [block ? ow : headW, t, c], mat: wood }),
  ];
  if (block) {
    const bw = c + E; // inner edge flush with the leg's, outer edge E past its outer edge
    parts.push(...[-1, 1].flatMap((s) => [
      k.box("Plinth block", { at: [s * (ow / 2 + bw / 2), -BLOCK_THICKNESS / 2, 0], size: [bw, BLOCK_THICKNESS, PLINTH_HEIGHT], mat: wood }),
      k.box("Rosette block", { at: [s * (ow / 2 + bw / 2), -BLOCK_THICKNESS / 2, oh - E], size: [bw, BLOCK_THICKNESS, c + E], mat: wood }),
    ]));
  }
  if (style === "headed") parts.push(k.box("Cap moulding", { at: [0, -(t + CAP.overhang) / 2, oh + c], size: [headW + 2 * CAP.overhang, t + CAP.overhang, CAP.height], mat: wood }));
  return parts;
});
