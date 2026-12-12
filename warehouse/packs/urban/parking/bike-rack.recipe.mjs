import { assemble } from "../../../kit/model.mjs";

const TUBE = 0.05;
const LOOP = { width: 0.7, height: 0.9, corner: 0.1 }; // an inverted U: the width between its legs (along Y), its height and the bevel at each top corner
const PITCH = 0.9; // loops stand this far apart, so a bike parks between each pair
const FLANGE = { size: 0.12, thickness: 0.01 };

export const meta = {
  id: "bike-rack",
  name: "Bike rack",
  category: "Urban",
  pack: "Parking",
  tags: ["parking", "bike rack", "bicycle", "inverted u", "cycle parking", "rack", "street", "steel"],
  description: "An inverted-U bicycle rack: steel tube loops 70 cm wide and 90 cm tall, 90 cm apart, each bolted down with a base flange; a bike parks across each loop. A three-loop rack by default, with a single and a five-loop version.",
  params: {
    loops: { default: 3, min: 1, max: 8, unit: "loops" },
    finish: { default: "steel", options: ["steel", "black", "postalBlue"] },
  },
  size: (p) => [(p.loops - 1) * PITCH + FLANGE.size, LOOP.width + FLANGE.size, LOOP.height],
};

export const variants = {
  default: { params: {}, requests: ["a bike rack", "a three loop inverted U bicycle rack", "a steel cycle parking rack"] },
  single: { params: { loops: 1, finish: "black" }, requests: ["a single inverted U bike hoop", "one black bicycle rack loop"] },
  five: { params: { loops: 5, finish: "postalBlue" }, requests: ["a five loop blue bike rack", "a long bicycle parking rack for ten bikes"] },
};

export const build = (input) => assemble(meta, input, (k, { loops, finish }) => {
  const half = LOOP.width / 2, top = LOOP.height - TUBE / 2, bevel = LOOP.corner;
  const path = [[-half, 0], [-half, top - bevel], [-half + bevel, top], [half - bevel, top], [half, top - bevel], [half, 0]];
  const loop = (i) => {
    const x = -((loops - 1) / 2) * PITCH + i * PITCH, tube = (j, [from, to]) => k.beam(`Tube ${j + 1}`, { across: "x", c: x, width: TUBE, from: [from[0], from[1]], to: [to[0], to[1]], t: TUBE, mat: finish });
    return k.group(`Loop ${i + 1}`,
      ...path.slice(0, -1).map((p, j) => tube(j, [p, path[j + 1]])),
      ...[-1, 1].map((s) => k.box("Flange", { at: [x, s * half, 0], size: [FLANGE.size, FLANGE.size, FLANGE.thickness], mat: "steel" })));
  };
  return [k.group("Loops", ...Array.from({ length: loops }, (_, i) => loop(i)))];
});
