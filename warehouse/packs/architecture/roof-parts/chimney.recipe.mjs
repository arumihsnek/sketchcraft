import { assemble } from "../../../kit/model.mjs";

const FLASHING = { overhang: 0.1, height: 0.08 };
const COURSES = [{ out: 0.03, h: 0.075 }, { out: 0.06, h: 0.075 }]; // corbelled brick courses under the crown
const CROWN = { out: 0.08, h: 0.06 };
const POT = { radius: 0.09, height: 0.28, wall: 0.012 };

export const meta = {
  id: "chimney",
  name: "Chimney",
  category: "Architecture",
  pack: "Roof parts",
  tags: ["architecture", "chimney", "roof", "chimney stack", "flue", "fireplace", "masonry", "roofing"],
  description: "A masonry chimney stack as it stands above the roof: a metal flashing skirt at its foot, the brick or stone stack, two corbelled courses and a concrete crown, with one or two clay flue pots on top. The stack stands on z = 0 (the roof surface); 70 x 55 cm and 1.2 m of stack by default, plus the pots.",
  params: {
    width: { default: 0.7, min: 0.45, max: 1.4, unit: "m" },
    depth: { default: 0.55, min: 0.45, max: 1.2, unit: "m" },
    height: { default: 1.2, min: 0.6, max: 2.5, unit: "m" },
    flues: { default: 1, min: 1, max: 2, unit: "flues" },
    masonry: { default: "brick", options: ["brick", "stone"] },
  },
  size: (p) => [p.width + 2 * FLASHING.overhang, p.depth + 2 * FLASHING.overhang, p.height + CROWN.h + POT.height],
};

export const variants = {
  default: { params: {}, requests: ["a chimney", "a brick chimney stack with one flue pot", "a roof chimney, 70 by 55 cm"] },
  double: { params: { width: 1.1, flues: 2, height: 1.6 }, requests: ["a double-flue brick chimney, 1.1 m wide", "a wide chimney stack with two chimney pots"] },
  stone: { params: { masonry: "stone", width: 0.9, depth: 0.7, height: 2 }, requests: ["a tall stone chimney, 2 m above the roof", "a big stone chimney stack with one flue"] },
};

export const build = (input) => assemble(meta, input, (k, { width, depth, height, flues, masonry }) => {
  const courseTop = height - COURSES.reduce((sum, c) => sum + c.h, 0);
  let z = courseTop;
  const courses = COURSES.map((c, i) => {
    const part = k.box(`Course ${i + 1}`, { at: [0, 0, z], size: [width + 2 * c.out, depth + 2 * c.out, c.h], mat: masonry });
    z += c.h;
    return part;
  });
  const pots = Array.from({ length: flues }, (_, i) => k.cyl(`Flue pot ${i + 1}`, {
    at: [flues === 1 ? 0 : (i === 0 ? -1 : 1) * width / 4, 0, height + CROWN.h], r: POT.radius, h: POT.height, mat: "terracotta",
    top: [{ type: "recess", inset: POT.wall, depth: POT.height / 2, floor: "black" }],
  }));
  return [
    k.box("Flashing", { at: [0, 0, 0], size: [width + 2 * FLASHING.overhang, depth + 2 * FLASHING.overhang, FLASHING.height], mat: "steel" }),
    k.box("Stack", { at: [0, 0, FLASHING.height], size: [width, depth, courseTop - FLASHING.height], mat: masonry }),
    ...courses,
    k.box("Crown", { at: [0, 0, height], size: [width + 2 * CROWN.out, depth + 2 * CROWN.out, CROWN.h], mat: "concrete" }),
    ...pots,
  ];
});
