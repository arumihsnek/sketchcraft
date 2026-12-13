import { assemble } from "../../../kit/model.mjs";
import { OUTDOOR_WOOD_PARAM } from "../../../kit/fixtures.mjs";

const POST = 0.07;
const DEPTH = 0.55;
const LATTICE = { thickness: 0.02, bar: 0.03, pitch: 0.15 };
const ARCH = { band: 0.07, steps: 12, ties: 5, tieSize: 0.04 }; // the arch's radial thickness, segments each side, cross ties along it
const FLAT = { beam: 0.1, rafter: 0.05, rafters: 6 };
const STYLES = ["arch", "flat"];

export const meta = {
  id: "arbor",
  name: "Garden arbor",
  category: "Landscape",
  pack: "Garden",
  tags: ["garden", "arbor", "arch", "trellis", "archway", "climbing plants", "entrance", "backyard"],
  description: "A garden arbor: two lattice sides with corner posts under a half-round arch (or a flat top with rafters), 1.2 m wide, 55 cm deep and 2.4 m tall by default.",
  params: {
    width: { default: 1.2, min: 0.9, max: 2.4, unit: "m" },
    height: { default: 2.4, min: 2, max: 3, unit: "m" },
    style: { default: "arch", options: STYLES },
    wood: OUTDOOR_WOOD_PARAM,
  },
  size: (p) => [p.width, DEPTH, p.height],
};

export const variants = {
  default: { params: {}, requests: ["a garden arbor", "an arched garden arbor with lattice sides", "a 1.2 m wide trellis arch"] },
  flat: { params: { style: "flat", wood: "paintedWhite", width: 1.1 }, requests: ["a flat-top white arbor", "a square garden archway with rafters"] },
  wide: { params: { width: 2, height: 2.7, wood: "pine" }, requests: ["a wide pine arbor, 2 m", "a tall rose arch for the path"] },
};

/** the points of the arch's two arcs, left to right along the outer curve then back along the inner one: [[x, z]] */
const archOutline = (outer, springZ) => {
  const inner = outer - ARCH.band, arc = (r, i) => { const a = Math.PI - (i * Math.PI) / ARCH.steps; return [r * Math.cos(a), springZ + r * Math.sin(a)]; };
  return [...Array.from({ length: ARCH.steps + 1 }, (_, i) => arc(outer, i)), ...Array.from({ length: ARCH.steps + 1 }, (_, i) => arc(inner, ARCH.steps - i))];
};

export const build = (input) => assemble(meta, input, (k, { width: W, height: H, style, wood }) => {
  const round = style === "arch", springZ = round ? H - W / 2 : H - FLAT.beam - FLAT.rafter, rows = Math.floor((springZ - LATTICE.bar) / LATTICE.pitch) + 1, cols = Math.floor((DEPTH - 2 * POST - LATTICE.bar) / LATTICE.pitch) + 1;
  const side = (s) => k.group("Side",
    k.group("Posts", ...[-1, 1].map((sy) => k.box("Post", { at: [s * (W / 2 - POST / 2), sy * (DEPTH / 2 - POST / 2), 0], size: [POST, POST, springZ], mat: wood }))),
    k.slats("Horizontal bars", { at: [s * (W / 2 - LATTICE.thickness / 2), 0, 0], size: [LATTICE.thickness, DEPTH - 2 * POST, LATTICE.bar], count: rows, pitch: [0, 0, LATTICE.pitch], mat: wood }),
    k.slats("Vertical bars", { at: [s * (W / 2 - LATTICE.thickness * 1.5), -((cols - 1) / 2) * LATTICE.pitch, 0], size: [LATTICE.thickness, LATTICE.bar, springZ], count: cols, pitch: [0, LATTICE.pitch, 0], mat: wood }));
  const top = round
    ? [k.prism("Arch", { across: "y", c: 0, width: DEPTH, outline: archOutline(W / 2, springZ), mat: wood }),
      k.group("Ties", ...Array.from({ length: ARCH.ties }, (_, i) => {
        const a = Math.PI * ((i + 1) / (ARCH.ties + 1)), r = W / 2 - ARCH.band / 2;
        return k.box(`Tie ${i + 1}`, { at: [r * Math.cos(a), 0, springZ + r * Math.sin(a) - ARCH.tieSize / 2], size: [ARCH.tieSize, DEPTH, ARCH.tieSize], mat: wood });
      }))]
    : [k.box("Beam", { at: [0, 0, springZ], size: [W, DEPTH, FLAT.beam], mat: wood }),
      k.slats("Rafters", { at: [-W / 2 + FLAT.rafter / 2, 0, springZ + FLAT.beam], size: [FLAT.rafter, DEPTH, FLAT.rafter], count: FLAT.rafters, pitch: [(W - FLAT.rafter) / (FLAT.rafters - 1), 0, 0], mat: wood })];
  return [side(-1), side(1), ...top];
});
