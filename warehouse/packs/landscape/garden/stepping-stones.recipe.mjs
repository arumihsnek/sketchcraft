import { assemble } from "../../../kit/model.mjs";
import { polygonOutline } from "../../../kit/plants.mjs";

const THICKNESS = 0.05;
const STAGGER = 0.08; // stones alternate this far left and right of the path's line
const GAP_SHARE = 0.55; // the gap between stones is this share of a stone's width
const SHAPES = ["round", "square", "flagstone"];

const pitchOf = (size) => size * (1 + GAP_SHARE);

export const meta = {
  id: "stepping-stones",
  name: "Stepping stones",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "stepping stones", "path", "pavers", "stone", "walkway", "landscape"],
  description: "A garden path of stepping stones: a line of stone slabs 5 cm thick, set a stride apart and staggered a little left and right. Round, square or irregular flagstone shaped; six 45 cm stones by default, running toward +Y.",
  params: {
    count: { default: 6, min: 2, max: 20, unit: "stones" },
    size: { default: 0.45, min: 0.3, max: 0.8, unit: "m" },
    shape: { default: "round", options: SHAPES },
  },
  size: (p) => [p.size + 2 * STAGGER, (p.count - 1) * pitchOf(p.size) + p.size, THICKNESS],
};

export const variants = {
  default: { params: {}, requests: ["stepping stones", "a path of six round stepping stones", "garden stepping stones, 45 cm"] },
  square: { params: { shape: "square", count: 5, size: 0.5 }, requests: ["square stepping stone pavers, five of them", "a path of 50 cm square pavers"] },
  flagstone: { params: { shape: "flagstone", count: 8, size: 0.4 }, requests: ["a flagstone stepping path, eight stones", "irregular stone path through the lawn"] },
};

export const build = (input) => assemble(meta, input, (k, { count, size, shape }) => {
  const pitch = pitchOf(size), stone = (i) => {
    const at = [(i % 2 ? 1 : -1) * STAGGER, -((count - 1) / 2) * pitch + i * pitch, 0];
    if (shape === "round") return k.cyl(`Stone ${i + 1}`, { at, r: size / 2, h: THICKNESS, mat: "stone" });
    if (shape === "square") return k.box(`Stone ${i + 1}`, { at, size: [size, size, THICKNESS], mat: "stone" });
    return k.plan(`Stone ${i + 1}`, { points: polygonOutline(size / 2, [at[0], at[1]]), z: 0, h: THICKNESS, taper: 0.92, mat: i % 2 ? "concrete" : "stone" });
  };
  return [k.group("Stones", ...Array.from({ length: count }, (_, i) => stone(i)))];
});
